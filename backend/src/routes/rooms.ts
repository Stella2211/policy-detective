import { createFactory } from "hono/factory"
import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import { createRoomSchema, joinRoomSchema, roomIdParamSchema } from "../schemas/rooms"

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
 * POST /rooms - ルームを作成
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

    // ルームを作成
    const result = await db
      .insert(schema.rooms)
      .values({
        id: roomId,
        name: body.name,
        hostPlayerId: body.hostPlayerId, // ホスト（政治家）のユーザーID
        isPublic: body.isPublic ?? true,
        password: body.password || null,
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

    return c.json(result[0], 201)
  },
)

/**
 * POST /rooms/:id/join - ルームに参加
 */
export const joinRoom = factory.createHandlers(
  zValidator("param", roomIdParamSchema),
  zValidator("json", joinRoomSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const { id } = c.req.valid("param")
    const body = c.req.valid("json")

    // ルームの存在確認
    const room = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.id, id))
      .limit(1)

    if (room.length === 0) {
      throw new HTTPException(404, { message: "Room not found" })
    }

    // パスワードチェック（非公開ルームの場合）
    if (!room[0].isPublic && room[0].password !== body.password) {
      throw new HTTPException(403, { message: "Invalid password" })
    }

    // セッションIDの生成
    const sessionId = crypto.randomUUID()

    // プレイヤーセッションを作成
    const result = await db
      .insert(schema.playerSessions)
      .values({
        id: sessionId,
        roomId: id,
        displayName: body.displayName,
        role: null, // 役割は後で割り当て
      })
      .returning()

    return c.json(result[0], 201)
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
