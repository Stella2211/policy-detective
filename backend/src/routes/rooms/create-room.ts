import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { createRoomSchema } from "../../schemas/rooms"
import { generateRoomPassword } from "../../utils/password"
import * as schema from "../../db/schema"

/**
 * POST /rooms - ルームを作成（政治家用）
 */
export const createRoom = factory.createHandlers(
  zValidator("json", createRoomSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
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
      const temp = shuffled[i]
      shuffled[i] = shuffled[j]
      shuffled[j] = temp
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
        hostPlayerId: body.hostPlayerId,
        isPublic,
        password,
        maxPlayers: body.maxPlayers || 3,
        status: "matching",
        isAiGame: body.isAiGame || false,
      })
      .returning()

    // 選択されたカードをroom_cardsテーブルに保存
    await db.insert(schema.roomCards).values(
      selectedCards.map((card) => ({
        roomId,
        cardId: card.id,
      })),
    )

    // ホストのプレイヤーセッションを作成
    const sessionId = crypto.randomUUID()
    await db.insert(schema.playerSessions).values({
      id: sessionId,
      roomId,
      userId: body.hostPlayerId,
      displayName: body.displayName,
      role: body.hostRole || "politician",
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
            roomId,
            roomName,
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
        password,
        sessionId,
      },
      201,
    )
  },
)
