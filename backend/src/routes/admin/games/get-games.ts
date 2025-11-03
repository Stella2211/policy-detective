import { count, desc, eq } from "drizzle-orm"
import { factory } from "../../../lib/factory"
import { createDb } from "../../../lib/database"
import * as schema from "../../../db/schema"

/**
 * GET /admin/games - ゲーム一覧を取得
 */
export const getAdminGames = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)

  // ゲーム情報とルーム情報をJOIN
  const gamesData = await db
    .select({
      game: schema.games,
      room: schema.rooms,
    })
    .from(schema.games)
    .leftJoin(schema.rooms, eq(schema.games.roomId, schema.rooms.id))
    .orderBy(desc(schema.games.startedAt))

  // 各ゲームのプレイヤー数を取得
  const gamesWithPlayers = await Promise.all(
    gamesData.map(async ({ game, room }) => {
      // プレイヤー数をカウント
      const playerCount = await db
        .select({ count: count() })
        .from(schema.playerSessions)
        .where(eq(schema.playerSessions.roomId, game.roomId))
        .then((result) => result[0]?.count ?? 0)

      return {
        ...game,
        roomName: room?.name ?? "不明",
        roomStatus: room?.status ?? "不明",
        playerCount,
      }
    }),
  )

  return c.json(gamesWithPlayers)
})
