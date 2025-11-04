import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../db/schema"
import type { PlayerInfo } from "../../types/websocket"
import type { GameRoomContext } from "./types"

/**
 * DBにセッション情報を保存
 */
export async function saveSessionToDB(
  ctx: GameRoomContext,
  playerId: string,
  playerInfo: PlayerInfo,
  userId: string,
): Promise<void> {
  try {
    const db = drizzle(ctx.env.policy_detective_db, { schema })

    await db.insert(schema.playerSessions).values({
      id: playerId,
      roomId: ctx.roomId,
      userId: userId,
      displayName: playerInfo.displayName,
      role: playerInfo.role,
      isHost: playerInfo.isHost,
      isConnected: true,
    })
  } catch (error) {
    console.error("Failed to save session to DB:", error)
  }
}

/**
 * DBのセッション情報を更新
 */
export async function updateSessionInDB(
  ctx: GameRoomContext,
  playerId: string,
  playerInfo: PlayerInfo,
  userId: string,
): Promise<void> {
  try {
    const db = drizzle(ctx.env.policy_detective_db, { schema })

    // 既存のセッション情報を削除
    await db
      .delete(schema.playerSessions)
      .where(eq(schema.playerSessions.userId, userId))

    // 新しいセッション情報を保存
    await db.insert(schema.playerSessions).values({
      id: playerId,
      roomId: ctx.roomId,
      userId: userId,
      displayName: playerInfo.displayName,
      role: playerInfo.role,
      isHost: playerInfo.isHost,
      isConnected: true,
    })
  } catch (error) {
    console.error("Failed to update session in DB:", error)
  }
}
