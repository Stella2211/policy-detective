import { eq } from "drizzle-orm"
import * as schema from "../../db/schema"
import type { JoinMessage } from "../../types/websocket"
import { createDb } from "../database"
import { checkAndScheduleDisconnectTimer } from "./disconnect-timer-manager"
import { findExistingSession, UUID_REGEX } from "./join-handlers/helpers"
import { handleNewJoin } from "./join-handlers/new-join"
import { handleReconnection } from "./join-handlers/reconnection"
import { broadcast, broadcastPlayersUpdate, sendError } from "./message-sender"
import { assignRoles } from "./role-manager"
import type { GameRoomContext } from "./types"

/**
 * プレイヤーの参加を処理
 */
export async function handleJoin(
  ctx: GameRoomContext,
  playerId: string,
  message: JoinMessage,
  socket: WebSocket,
  ipAddress: string | null,
  onAddAiPlayer: (role: "politician" | "detective") => Promise<void>,
): Promise<void> {
  // userIdの形式を検証
  if (!message.userId || !UUID_REGEX.test(message.userId)) {
    sendError(socket, "無効なユーザーIDです")
    socket.close()
    return
  }

  // 再接続の場合
  const existingSession = findExistingSession(ctx, message.userId)
  if (existingSession) {
    await handleReconnection(
      ctx,
      playerId,
      existingSession,
      message,
      socket,
      ipAddress,
    )
    return
  }

  // 新規参加の場合
  await handleNewJoin(ctx, playerId, message, socket, ipAddress, onAddAiPlayer)
}

/**
 * プレイヤーの切断を処理
 */
export async function handleDisconnect(
  ctx: GameRoomContext,
  playerId: string,
): Promise<void> {
  const session = ctx.sessions.get(playerId)
  if (!session) {
    return
  }

  const disconnectedRole = session.info.role

  // セッションから削除
  ctx.sessions.delete(playerId)

  // ゲーム状態から削除
  if (ctx.gameState) {
    if (ctx.gameState.politicianPlayerId === playerId) {
      ctx.gameState.politicianPlayerId = undefined
    }
    ctx.gameState.detectivePlayerIds = ctx.gameState.detectivePlayerIds.filter(
      (id) => id !== playerId,
    )

    // 役割を再割り当て
    assignRoles(ctx)

    // ゲーム状態を永続化（Durable Object再起動後も正しい状態を維持するため）
    await ctx.persistGameState()
  }

  // 他のプレイヤーに退出を通知
  broadcast(ctx, {
    type: "player_left",
    playerId,
  })

  // プレイヤーリストを更新
  broadcastPlayersUpdate(ctx)

  // マッチング中の失敗条件をチェック
  if (ctx.gameState && ctx.gameState.status === "matching") {
    const hasPlayers = ctx.sessions.size > 0
    const hasPolitician = ctx.gameState.politicianPlayerId !== undefined

    // メンバーが0人、または政治家がいなくなった場合はマッチング失敗
    if (!hasPlayers || !hasPolitician) {
      await handleMatchingFailed(
        ctx,
        !hasPlayers ? "no_players" : "no_politician",
      )
      return
    }
  }

  // 切断タイマーのチェック（AI対戦モードでない & ゲーム終了していない場合のみ）
  if (!ctx.isAiGame && ctx.gameState && ctx.gameState.status !== "finished") {
    await checkAndScheduleDisconnectTimer(ctx, disconnectedRole)
  }
}

/**
 * マッチング失敗を処理
 */
async function handleMatchingFailed(
  ctx: GameRoomContext,
  reason: "no_players" | "no_politician",
): Promise<void> {
  if (!ctx.gameState) {
    return
  }

  // ゲーム状態をmatching_failedに更新
  ctx.gameState.status = "matching_failed"
  await ctx.persistGameState()

  // DBのルーム状態を更新
  const db = createDb(ctx.env.policy_detective_db)
  await db
    .update(schema.rooms)
    .set({ status: "matching_failed" })
    .where(eq(schema.rooms.id, ctx.roomId))

  // 理由メッセージを作成
  const reasonMessage =
    reason === "no_players"
      ? "全てのプレイヤーが退出したため、マッチングが失敗しました"
      : "政治家役のプレイヤーが退出したため、マッチングが失敗しました"

  // 残りのプレイヤーにマッチング失敗を通知
  broadcast(ctx, {
    type: "matching_failed",
    reason: reasonMessage,
  })
}

// 公開APIとして再エクスポート
export { assignRoles } from "./role-manager"
export { saveSessionToDB, updateSessionInDB } from "./session-db"
