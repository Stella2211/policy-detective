import { eq } from "drizzle-orm"
import * as schema from "../../db/schema"
import { createDb } from "../database"
import { broadcast } from "./message-sender"
import type { GameRoomContext, MatchingTimeoutInfo } from "./types"

/**
 * マッチングタイムアウトタイマーのスケジュール（1時間後）
 */
export async function scheduleMatchingTimeout(
  ctx: GameRoomContext,
): Promise<void> {
  // AI対戦モードの場合はタイムアウトを設定しない
  if (ctx.isAiGame) {
    return
  }

  const scheduledAt = Date.now()
  const timeoutInfo: MatchingTimeoutInfo = {
    scheduledAt,
  }

  try {
    // Durable Objects Alarmを設定（1時間後）
    const alarmTime = scheduledAt + 60 * 60 * 1000 // 1時間 = 3600秒 = 3600000ミリ秒
    await ctx.ctx.storage.setAlarm(alarmTime)

    // ストレージに情報を保存
    await ctx.ctx.storage.put("matchingTimeoutInfo", timeoutInfo)

    // コンテキストを更新
    ctx.matchingTimeoutInfo = timeoutInfo
  } catch (error) {
    console.error(
      "[MATCHING-TIMEOUT] Failed to schedule matching timeout:",
      error,
    )
    // タイマー情報をクリア
    ctx.matchingTimeoutInfo = null
  }
}

/**
 * マッチングタイムアウトタイマーのキャンセル
 */
export async function cancelMatchingTimeout(
  ctx: GameRoomContext,
): Promise<void> {
  if (!ctx.matchingTimeoutInfo) return

  ctx.matchingTimeoutInfo = null
  await ctx.ctx.storage.delete("matchingTimeoutInfo")

  // disconnectTimerが設定されていない場合のみalarmをクリア
  if (!ctx.disconnectTimerInfo) {
    await ctx.ctx.storage.deleteAlarm()
  }
}

/**
 * マッチングタイムアウト処理を実行
 * 1時間経過してもマッチングが完了していない場合、ルームを解散
 */
export async function handleMatchingTimeout(
  ctx: GameRoomContext,
): Promise<void> {
  if (!ctx.gameState) {
    return
  }

  // マッチング中でない場合は何もしない
  if (ctx.gameState.status !== "matching") {
    ctx.matchingTimeoutInfo = null
    await ctx.ctx.storage.delete("matchingTimeoutInfo")
    return
  }

  // AI対戦モードの場合は何もしない
  if (ctx.isAiGame) {
    ctx.matchingTimeoutInfo = null
    await ctx.ctx.storage.delete("matchingTimeoutInfo")
    return
  }

  // ゲーム状態を更新
  ctx.gameState.status = "matching_failed"
  await ctx.persistGameState()

  // DBのルーム状態を更新
  const db = createDb(ctx.env.policy_detective_db)
  await db
    .update(schema.rooms)
    .set({ status: "matching_failed" })
    .where(eq(schema.rooms.id, ctx.roomId))

  // すべてのプレイヤーにマッチングタイムアウトを通知
  broadcast(ctx, {
    type: "matching_failed",
    reason: "マッチング開始から1時間が経過したため、マッチングが中止されました",
  })

  // すべての接続をクローズ
  for (const [playerId, session] of ctx.sessions) {
    if (session.socket.readyState === WebSocket.OPEN) {
      try {
        session.socket.close(1000, "Matching timeout")
      } catch (error) {
        console.error(
          `[MATCHING-TIMEOUT] Failed to close connection for player ${playerId}:`,
          error,
        )
      }
    }
  }

  // セッションをクリア
  ctx.sessions.clear()

  // タイマー情報をクリア
  ctx.matchingTimeoutInfo = null
  await ctx.ctx.storage.delete("matchingTimeoutInfo")
}
