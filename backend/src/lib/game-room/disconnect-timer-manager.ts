import { broadcast } from "./message-sender"
import type { DisconnectTimerInfo, GameRoomContext } from "./types"

type PlayerRole = "politician" | "detective"

/**
 * 切断タイマーのチェックとスケジュール
 * @param ctx GameRoomのコンテキスト
 * @param disconnectedRole 切断したプレイヤーの役割
 */
export async function checkAndScheduleDisconnectTimer(
  ctx: GameRoomContext,
  disconnectedRole: PlayerRole,
): Promise<void> {
  if (!ctx.gameState) return

  // 政治家が切断した場合
  if (disconnectedRole === "politician" && !ctx.gameState.politicianPlayerId) {
    await scheduleAiReplacement(ctx, "politician")
    return
  }

  // 全探偵が切断した場合
  if (
    disconnectedRole === "detective" &&
    ctx.gameState.detectivePlayerIds.length === 0
  ) {
    await scheduleAiReplacement(ctx, "detective")
    return
  }
}

/**
 * AI置換のスケジュール（5分後）
 * @param ctx GameRoomのコンテキスト
 * @param role 置換する役割
 */
export async function scheduleAiReplacement(
  ctx: GameRoomContext,
  role: "politician" | "detective",
): Promise<void> {
  const scheduledAt = Date.now()
  const timerInfo: DisconnectTimerInfo = {
    role,
    scheduledAt,
  }

  try {
    // マッチングタイムアウトタイマーをクリア（Durable Objects Alarmは1つしか設定できないため）
    // ストレージから直接削除（ctx.matchingTimeoutInfoがnullでも削除する）
    ctx.matchingTimeoutInfo = null
    await ctx.ctx.storage.delete("matchingTimeoutInfo")

    // Durable Objects Alarmを設定（5分後）
    const alarmTime = scheduledAt + 5 * 60 * 1000
    await ctx.ctx.storage.setAlarm(alarmTime)

    // ストレージに情報を保存
    await ctx.ctx.storage.put("disconnectTimerInfo", timerInfo)

    // コンテキストを更新
    ctx.disconnectTimerInfo = timerInfo

    // 他のプレイヤーに通知
    broadcast(ctx, {
      type: "disconnect_timer_started",
      role,
      waitTimeSeconds: 300, // 5分 = 300秒
    })
  } catch (error) {
    console.error(
      "[DISCONNECT-TIMER] Failed to schedule AI replacement:",
      error,
    )
    // タイマー情報をクリア
    ctx.disconnectTimerInfo = null
  }
}

/**
 * 切断タイマーのキャンセル
 * @param ctx GameRoomのコンテキスト
 */
export async function cancelDisconnectTimer(
  ctx: GameRoomContext,
): Promise<void> {
  if (!ctx.disconnectTimerInfo) return

  ctx.disconnectTimerInfo = null
  await ctx.ctx.storage.delete("disconnectTimerInfo")
  await ctx.ctx.storage.deleteAlarm()

  // 他のプレイヤーに通知
  broadcast(ctx, {
    type: "disconnect_timer_canceled",
  })
}
