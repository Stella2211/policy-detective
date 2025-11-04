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
    await db.delete(schema.questions)
    await db.delete(schema.games)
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
      // マッチング中のルームを作成
      await db.insert(schema.rooms).values({
        id: "matching-room",
        name: "Matching Room",
        status: "matching",
        isPublic: true,
        maxPlayers: 3,
      })

      const response = await authClient.admin.rooms["stop-matching"].$post({
        json: { roomId: "matching-room" },
      })

      expect(response.status).toBe(200)

      const result = await response.json()
      expect(result.success).toBe(true)
      expect(result.roomId).toBe("matching-room")

      // ルームのステータスが更新されたことを確認
      const updatedRoom = await db
        .select()
        .from(schema.rooms)
        .where(eq(schema.rooms.id, "matching-room"))
        .then((rows) => rows[0])

      expect(updatedRoom.status).toBe("matching_failed")
      expect(updatedRoom.closedAt).not.toBeNull()
    })

    it("should return 404 for non-existent room", async () => {
      const response = await authClient.admin.rooms["stop-matching"].$post({
        json: { roomId: "non-existent" },
      })

      expect(response.status).toBe(404)

      const result = await response.json()
      expect(result.error).toBe("ルームが見つかりません")
    })
  })

  describe("DELETE /admin/rooms/:roomId", () => {
    it("should delete a room and all related data", async () => {
      // テストデータを準備
      const roomId = "test-room"

      // ルームを作成
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Test Room",
        status: "finished",
        isPublic: true,
        maxPlayers: 3,
      })

      // カードを作成（ゲームに必要）
      const card = await db
        .insert(schema.cards)
        .values({
          title: "Test Card",
          description: "Test Description",
        })
        .returning()

      // ゲームを作成
      const game = await db
        .insert(schema.games)
        .values({
          id: "test-game",
          roomId,
          selectedCardId: card[0].id,
          detectivePlayerIds: JSON.stringify(["player1"]),
        })
        .returning()

      // 質問を作成
      await db.insert(schema.questions).values({
        id: "test-question",
        gameId: game[0].id,
        questionNumber: 1,
        questionText: "Test question?",
        askerPlayerId: "player1",
      })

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
      expect(result.success).toBe(true)
      expect(result.roomId).toBe(roomId)

      // 関連データが削除されたことを確認
      const remainingRooms = await db
        .select()
        .from(schema.rooms)
        .where(eq(schema.rooms.id, roomId))
      expect(remainingRooms).toHaveLength(0)

      const remainingGames = await db
        .select()
        .from(schema.games)
        .where(eq(schema.games.roomId, roomId))
      expect(remainingGames).toHaveLength(0)

      const remainingQuestions = await db
        .select()
        .from(schema.questions)
        .where(eq(schema.questions.gameId, game[0].id))
      expect(remainingQuestions).toHaveLength(0)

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
      const response = await authClient.admin.rooms[":roomId"].$delete({
        param: { roomId: "non-existent" },
      })

      expect(response.status).toBe(404)

      const result = await response.json()
      expect(result.error).toBe("ルームが見つかりません")
    })

    it("should handle rooms with no games gracefully", async () => {
      // ゲームのないルームを作成
      await db.insert(schema.rooms).values({
        id: "empty-room",
        name: "Empty Room",
        status: "matching",
        isPublic: true,
        maxPlayers: 3,
      })

      const response = await authClient.admin.rooms[":roomId"].$delete({
        param: { roomId: "empty-room" },
      })

      expect(response.status).toBe(200)

      const result = await response.json()
      expect(result.success).toBe(true)
    })
  })
})
