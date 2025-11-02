import { createFactory } from "hono/factory"
import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { and, eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import { createRoomSchema, joinRoomByPasswordSchema, randomMatchSchema, roomIdParamSchema } from "../schemas/rooms"
import { generateRoomPassword } from "../utils/password"

type Bindings = Cloudflare.Env

const factory = createFactory<{ Bindings: Bindings }>()

/**
 * GET /rooms - マッチング中のルーム一覧を取得
 */
export const getRooms = factory.createHandlers(async (c) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  // マッチング中のルームのみを返す
  const rooms = await db
    .select()
    .from(schema.rooms)
    .where(eq(schema.rooms.status, "matching"))
  return c.json(rooms)
})

/**
 * GET /rooms/:id - ルーム詳細を取得
 */
export const getRoom = factory.createHandlers(
  zValidator("param", roomIdParamSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const { id } = c.req.valid("param")

    const room = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.id, id))
      .limit(1)

    if (room.length === 0) {
      throw new HTTPException(404, { message: "Room not found" })
    }

    // この部屋で使用するカードを取得
    const roomCardsData = await db
      .select({
        id: schema.cards.id,
        title: schema.cards.title,
        description: schema.cards.description,
        imageUrl: schema.cards.imageUrl,
      })
      .from(schema.roomCards)
      .where(eq(schema.roomCards.roomId, id))
      .innerJoin(schema.cards, eq(schema.roomCards.cardId, schema.cards.id))

    return c.json({
      ...room[0],
      cards: roomCardsData,
    })
  },
)

/**
 * POST /rooms - ルームを作成（政治家用）
 */
export const createRoom = factory.createHandlers(
  zValidator("json", createRoomSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const body = c.req.valid("json")

    // アクティブなカードを取得
    const activeCards = await db
      .select()
      .from(schema.cards)
      .where(eq(schema.cards.isActive, true))

    // カードが11枚以上あることを確認
    if (activeCards.length < 11) {
      throw new HTTPException(400, {
        message: "アクティブなカードが11枚未満です。カードを追加してください。",
      })
    }

    // カードをランダムに11枚選択（Fisher-Yatesシャッフル）
    const shuffled = [...activeCards]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    const selectedCards = shuffled.slice(0, 11)

    // UUIDの生成
    const roomId = crypto.randomUUID()

    // パスワードの生成（必要な場合）
    const password = body.withPassword ? generateRoomPassword() : null
    const isPublic = !body.withPassword

    // 部屋名を自動生成（UUIDの最初の8桁を使用）
    const roomName = `ルーム-${roomId.slice(0, 8)}`

    // ルームを作成
    const room = await db
      .insert(schema.rooms)
      .values({
        id: roomId,
        name: roomName,
        hostPlayerId: body.hostPlayerId, // ホスト（政治家）のユーザーID
        isPublic: isPublic,
        password: password,
        maxPlayers: body.maxPlayers || 3,
        status: "matching", // 初期状態はマッチング中
      })
      .returning()

    // 選択されたカードをroom_cardsテーブルに保存
    await db.insert(schema.roomCards).values(
      selectedCards.map((card) => ({
        roomId: roomId,
        cardId: card.id,
      })),
    )

    // ホスト（政治家）のプレイヤーセッションを作成
    const sessionId = crypto.randomUUID()
    await db.insert(schema.playerSessions).values({
      id: sessionId,
      roomId: roomId,
      userId: body.hostPlayerId,
      displayName: body.displayName,
      role: "politician", // ホストは常に政治家
      isHost: true,
    })

    // 公開部屋の場合、待機中の探偵に通知
    if (isPublic) {
      try {
        const queueId = c.env.MATCHMAKING_QUEUE.idFromName("global")
        const queueStub = c.env.MATCHMAKING_QUEUE.get(queueId)
        await queueStub.fetch("https://matchmaking-queue/notify-room", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roomId: roomId,
            roomName: roomName,
          }),
        })
      } catch (error) {
        // 通知失敗は無視（待機中の探偵がいない場合など）
        console.warn("Failed to notify matchmaking queue:", error)
      }
    }

    return c.json(
      {
        ...room[0],
        password: password, // パスワードがある場合はレスポンスに含める
        sessionId: sessionId, // セッションIDも返す
      },
      201,
    )
  },
)

/**
 * POST /rooms/random-match - ランダムマッチング（探偵用）
 */
export const randomMatch = factory.createHandlers(
  zValidator("json", randomMatchSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const body = c.req.valid("json")

    // matching状態の公開ルームを検索
    const availableRooms = await db
      .select()
      .from(schema.rooms)
      .where(and(eq(schema.rooms.status, "matching"), eq(schema.rooms.isPublic, true)))

    if (availableRooms.length === 0) {
      throw new HTTPException(404, { message: "利用可能なルームがありません" })
    }

    // 各ルームの現在のプレイヤー数を取得
    const roomsWithPlayerCount = await Promise.all(
      availableRooms.map(async (room) => {
        const players = await db
          .select()
          .from(schema.playerSessions)
          .where(eq(schema.playerSessions.roomId, room.id))

        return {
          room,
          playerCount: players.length,
        }
      }),
    )

    // 満員でないルームをフィルタリング
    const joinableRooms = roomsWithPlayerCount.filter(
      ({ room, playerCount }) => playerCount < room.maxPlayers,
    )

    if (joinableRooms.length === 0) {
      throw new HTTPException(404, { message: "すべてのルームが満員です" })
    }

    // プレイヤー数が最も少ないルームを選択
    const targetRoom = joinableRooms.reduce((min, current) =>
      current.playerCount < min.playerCount ? current : min,
    )

    // セッションIDの生成
    const sessionId = crypto.randomUUID()

    // プレイヤーセッションを作成（探偵として）
    const session = await db
      .insert(schema.playerSessions)
      .values({
        id: sessionId,
        roomId: targetRoom.room.id,
        userId: body.userId,
        displayName: body.displayName,
        role: "detective", // 探偵として参加
        isHost: false,
      })
      .returning()

    return c.json(
      {
        ...session[0],
        roomId: targetRoom.room.id,
        roomName: targetRoom.room.name,
      },
      201,
    )
  },
)

/**
 * POST /rooms/join-by-password - パスワードでルームに参加（探偵用）
 */
export const joinRoomByPassword = factory.createHandlers(
  zValidator("json", joinRoomByPasswordSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const body = c.req.valid("json")

    // パスワードでルームを検索
    const rooms = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.password, body.password))
      .limit(1)

    if (rooms.length === 0) {
      throw new HTTPException(404, { message: "パスワードが正しくありません" })
    }

    const room = rooms[0]

    // ルームの状態確認（matching状態のみ参加可能）
    if (room.status !== "matching") {
      throw new HTTPException(400, { message: "このルームは参加できません" })
    }

    // 現在のプレイヤー数を確認
    const currentPlayers = await db
      .select()
      .from(schema.playerSessions)
      .where(eq(schema.playerSessions.roomId, room.id))

    if (currentPlayers.length >= room.maxPlayers) {
      throw new HTTPException(400, { message: "ルームが満員です" })
    }

    // セッションIDの生成
    const sessionId = crypto.randomUUID()

    // プレイヤーセッションを作成（探偵として）
    const session = await db
      .insert(schema.playerSessions)
      .values({
        id: sessionId,
        roomId: room.id,
        userId: crypto.randomUUID(), // 一時的なユーザーID（後でWebSocket接続時に更新）
        displayName: body.displayName,
        role: "detective", // 探偵として参加
        isHost: false,
      })
      .returning()

    return c.json(
      {
        ...session[0],
        roomId: room.id,
        roomName: room.name,
      },
      201,
    )
  },
)

/**
 * POST /rooms/:id/start-game - マッチングを終了してカード選択段階に移行
 */
export const startGame = factory.createHandlers(
  zValidator("param", roomIdParamSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const { id } = c.req.valid("param")

    // ルームの存在確認
    const room = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.id, id))
      .limit(1)

    if (room.length === 0) {
      throw new HTTPException(404, { message: "Room not found" })
    }

    // ステータスを card_selecting に更新
    const result = await db
      .update(schema.rooms)
      .set({ status: "card_selecting" })
      .where(eq(schema.rooms.id, id))
      .returning()

    return c.json(result[0])
  },
)

/**
 * DELETE /rooms/:id - ルームを削除
 */
export const deleteRoom = factory.createHandlers(
  zValidator("param", roomIdParamSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const { id } = c.req.valid("param")

    const result = await db
      .delete(schema.rooms)
      .where(eq(schema.rooms.id, id))
      .returning()

    if (result.length === 0) {
      throw new HTTPException(404, { message: "Room not found" })
    }

    return c.json({ message: "Room deleted successfully" })
  },
)
