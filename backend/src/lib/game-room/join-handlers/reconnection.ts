import type { JoinMessage, PlayerInfo } from "../../../types/websocket"
import type { GameRoomContext, PlayerSession } from "../types"
import {
  broadcast,
  broadcastPlayersUpdate,
  sendToPlayer,
} from "../message-sender"
import { updateSessionInDB } from "../session-db"
import { cancelTimerIfNeeded, updatePlayerIdInGameState } from "./helpers"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../../db/schema"
import { eq } from "drizzle-orm"

/**
 * 再接続を処理
 */
export async function handleReconnection(
  ctx: GameRoomContext,
  playerId: string,
  existingSession: { session: PlayerSession; playerId: string },
  message: JoinMessage,
  socket: WebSocket,
): Promise<void> {
  // AI対戦モードを設定（DBから取得して常に同期）
  const db = drizzle(ctx.env.policy_detective_db, { schema })
  const room = await db
    .select()
    .from(schema.rooms)
    .where(eq(schema.rooms.id, ctx.roomId))
    .limit(1)

  if (room.length > 0) {
    ctx.isAiGame = room[0].isAiGame ?? false
    console.log(`[RECONNECTION] Set isAiGame to ${ctx.isAiGame} from DB for room ${ctx.roomId}`)
  }

  // 古い接続を切断
  try {
    existingSession.session.socket.close()
  } catch (e) {
    console.error(`[JOIN-ERROR] Failed to close old socket:`, e)
  }

  // セッション情報を更新（役割、表示名、isHostは維持）
  const updatedPlayerInfo: PlayerInfo = {
    ...existingSession.session.info,
    id: playerId,
    isConnected: true,
  }

  // 古いセッションを削除
  ctx.sessions.delete(existingSession.playerId)

  // 新しいセッションを追加
  ctx.sessions.set(playerId, {
    socket,
    info: updatedPlayerInfo,
    userId: message.userId,
  })

  // ゲーム状態内のプレイヤーIDも更新
  updatePlayerIdInGameState(ctx, existingSession.playerId, playerId)

  // DBのセッション情報を更新
  await updateSessionInDB(ctx, playerId, updatedPlayerInfo, message.userId)

  // 再接続したプレイヤーに役割を送信
  sendToPlayer(ctx, playerId, {
    type: "role_assigned",
    role: updatedPlayerInfo.role,
  })

  // 全員に更新を通知
  broadcastPlayersUpdate(ctx)

  // 他のプレイヤーに再参加通知
  broadcast(
    ctx,
    {
      type: "player_joined",
      player: updatedPlayerInfo,
    },
    playerId,
  )

  // 切断タイマーをキャンセル（該当する役割の場合）
  await cancelTimerIfNeeded(ctx, updatedPlayerInfo.role)
}
