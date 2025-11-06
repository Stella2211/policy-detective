import { describe, it, expect, beforeAll, beforeEach } from "vitest"
import { env } from "cloudflare:test"
import { drizzle } from "drizzle-orm/d1"
import { eq } from "drizzle-orm"
import * as schema from "../../../../db/schema"
import {
  testClient,
  getValidTestToken,
  createAuthClient,
} from "../../../../test-helpers"
import { applyMigrations } from "../../../../test-setup"
import type { AppType } from "../../../../index"
import type { hc } from "hono/client"

describe("Admin Rooms API", () => {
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

    // テーブルをクリーンアップ（依存関係の順に削除）
    await db.delete(schema.playerSessions)
    await db.delete(schema.roomCards)
    await db.delete(schema.rooms)
  })

  describe("GET /admin/rooms", () => {
    it("should return empty array when no rooms exist", async () => {
      const response = await authClient.admin.rooms.$get()
      expect(response.status).toBe(200)

      const rooms = await response.json()
      expect(Array.isArray(rooms)).toBe(true)
      expect(rooms).toHaveLength(0)
    })

    it("should return all rooms", async () => {
      // テストルームを作成
      await db.insert(schema.rooms).values([
        {
          id: "room-1",
          name: "Test Room 1",
          status: "matching",
          isPublic: true,
          maxPlayers: 3,
        },
        {
          id: "room-2",
          name: "Test Room 2",
          status: "finished",
          isPublic: false,
          maxPlayers: 2,
        },
      ])

      const response = await authClient.admin.rooms.$get()
      expect(response.status).toBe(200)

      const rooms = await response.json()
      expect(Array.isArray(rooms)).toBe(true)
      expect(rooms).toHaveLength(2)
      expect(rooms[0].name).toBe("Test Room 1")
      expect(rooms[1].name).toBe("Test Room 2")
    })
  })

  describe("POST /admin/rooms/stop-matching", () => {
    it("should stop matching and update room status", async () => {
      const testRoomId = "550e8400-e29b-41d4-a716-446655440000"
      // マッチング中のルームを作成
      await db.insert(schema.rooms).values({
        id: testRoomId,
        name: "Matching Room",
        status: "matching",
        isPublic: true,
        maxPlayers: 3,
      })

      const response = await authClient.admin.rooms["stop-matching"].$post({
        json: { roomId: testRoomId },
      })

      expect(response.status).toBe(200)

      const result = await response.json()
      if ("error" in result) {
        throw new Error(`Unexpected error: ${result.error}`)
      }
      expect(result.success).toBe(true)
      expect(result.roomId).toBe(testRoomId)

      // ルームのステータスが更新されたことを確認
      const updatedRoom = await db
        .select()
        .from(schema.rooms)
        .where(eq(schema.rooms.id, testRoomId))
        .then((rows) => rows[0])

      expect(updatedRoom.status).toBe("matching_failed")
      expect(updatedRoom.closedAt).not.toBeNull()
    })

    it("should return 404 for non-existent room", async () => {
      const nonExistentId = "550e8400-e29b-41d4-a716-446655440001"
      const response = await authClient.admin.rooms["stop-matching"].$post({
        json: { roomId: nonExistentId },
      })

      expect(response.status).toBe(404)

      const result = await response.json()
      if ("success" in result) {
        throw new Error("Expected error response")
      }
      expect(result.error).toBe("ルームが見つかりません")
    })
  })

  describe("DELETE /admin/rooms/:roomId", () => {
    it("should delete a room and all related data", async () => {
      // テストデータを準備
      const roomId = "550e8400-e29b-41d4-a716-446655440010"

      // ルームを作成
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Test Room",
        status: "finished",
        isPublic: true,
        maxPlayers: 3,
      })

      // カードを作成
      const card = await db
        .insert(schema.cards)
        .values({
          title: "Test Card",
          description: "Test Description",
        })
        .returning()

      // プレイヤーセッションを作成
      await db.insert(schema.playerSessions).values({
        id: "test-session",
        roomId,
        displayName: "Test Player",
      })

      // ルームカードを作成
      await db.insert(schema.roomCards).values({
        roomId,
        cardId: card[0].id,
      })

      // ルームを削除
      const response = await authClient.admin.rooms[":roomId"].$delete({
        param: { roomId },
      })

      expect(response.status).toBe(200)

      const result = await response.json()
      if ("error" in result) {
        throw new Error(`Unexpected error: ${result.error}`)
      }
      expect(result.success).toBe(true)
      expect(result.roomId).toBe(roomId)

      // 関連データが削除されたことを確認（CASCADE DELETEにより）
      const remainingRooms = await db
        .select()
        .from(schema.rooms)
        .where(eq(schema.rooms.id, roomId))
      expect(remainingRooms).toHaveLength(0)

      const remainingSessions = await db
        .select()
        .from(schema.playerSessions)
        .where(eq(schema.playerSessions.roomId, roomId))
      expect(remainingSessions).toHaveLength(0)

      const remainingRoomCards = await db
        .select()
        .from(schema.roomCards)
        .where(eq(schema.roomCards.roomId, roomId))
      expect(remainingRoomCards).toHaveLength(0)
    })

    it("should return 404 for non-existent room", async () => {
      const nonExistentId = "550e8400-e29b-41d4-a716-446655440011"
      const response = await authClient.admin.rooms[":roomId"].$delete({
        param: { roomId: nonExistentId },
      })

      expect(response.status).toBe(404)

      const result = await response.json()
      if ("success" in result) {
        throw new Error("Expected error response")
      }
      expect(result.error).toBe("ルームが見つかりません")
    })

    it("should handle rooms with no related data gracefully", async () => {
      const emptyRoomId = "550e8400-e29b-41d4-a716-446655440012"
      // 関連データのないルームを作成
      await db.insert(schema.rooms).values({
        id: emptyRoomId,
        name: "Empty Room",
        status: "matching",
        isPublic: true,
        maxPlayers: 3,
      })

      const response = await authClient.admin.rooms[":roomId"].$delete({
        param: { roomId: emptyRoomId },
      })

      expect(response.status).toBe(200)

      const result = await response.json()
      if ("error" in result) {
        throw new Error(`Unexpected error: ${result.error}`)
      }
      expect(result.success).toBe(true)
    })
  })
})
