import type { JoinMessage } from "../../types/websocket"
import type { GameRoomContext } from "./types"
import { broadcast, broadcastPlayersUpdate, sendError } from "./message-sender"
import { checkAndScheduleDisconnectTimer } from "./disconnect-timer-manager"
import { assignRoles } from "./role-manager"
import { findExistingSession, UUID_REGEX } from "./join-handlers/helpers"
import { handleReconnection } from "./join-handlers/reconnection"
import { handleNewJoin } from "./join-handlers/new-join"

/**
 * プレイヤーの参加を処理
 */
export async function handleJoin(
  ctx: GameRoomContext,
  playerId: string,
  message: JoinMessage,
  socket: WebSocket,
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
    await handleReconnection(ctx, playerId, existingSession, message, socket)
    return
  }

  // 新規参加の場合
  await handleNewJoin(ctx, playerId, message, socket, onAddAiPlayer)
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
    ctx.gameState.detectivePlayerIds =
      ctx.gameState.detectivePlayerIds.filter((id) => id !== playerId)
    ctx.gameState.spectatorPlayerIds =
      ctx.gameState.spectatorPlayerIds.filter((id) => id !== playerId)

    // 役割を再割り当て
    assignRoles(ctx)
  }

  // 他のプレイヤーに退出を通知
  broadcast(ctx, {
    type: "player_left",
    playerId,
  })

  // プレイヤーリストを更新
  broadcastPlayersUpdate(ctx)

  // 切断タイマーのチェック（AI対戦モードでない & ゲーム終了していない場合のみ）
  if (
    !ctx.isAiGame &&
    ctx.gameState &&
    ctx.gameState.status !== "finished"
  ) {
    await checkAndScheduleDisconnectTimer(ctx, disconnectedRole)
  }
}

// 公開APIとして再エクスポート
export { assignRoles } from "./role-manager"
export { saveSessionToDB, updateSessionInDB } from "./session-db"
