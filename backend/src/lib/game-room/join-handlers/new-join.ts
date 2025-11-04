import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../../db/schema"
import type { JoinMessage, PlayerInfo } from "../../../types/websocket"
import type { GameRoomContext } from "../types"
import {
  broadcast,
  broadcastPlayersUpdate,
  sendToPlayer,
} from "../message-sender"
import { assignRoles } from "../role-manager"
import { saveSessionToDB } from "../session-db"
import {
  cancelTimerIfNeeded,
  getHostRole,
  initializeOrUpdateGameState,
  removeDuplicateDisplayName,
} from "./helpers"

/**
 * 新規参加を処理
 */
export async function handleNewJoin(
  ctx: GameRoomContext,
  playerId: string,
  message: JoinMessage,
  socket: WebSocket,
  onAddAiPlayer: (role: "politician" | "detective") => Promise<void>,
): Promise<void> {
  // 同じ表示名の古い接続を削除
  removeDuplicateDisplayName(ctx, message.displayName, message.userId)

  // DBから部屋情報を取得
  const db = drizzle(ctx.env.policy_detective_db, { schema })
  const room = await db
    .select()
    .from(schema.rooms)
    .where(eq(schema.rooms.id, ctx.roomId))
    .limit(1)

  const isHost = room.length > 0 && room[0].hostPlayerId === message.userId

  // AI対戦モードを設定（初回のみ）
  if (room.length > 0 && ctx.sessions.size === 0) {
    ctx.isAiGame = room[0].isAiGame ?? false
  }

  // 役割を決定
  let role: "politician" | "detective" | "spectator" = "spectator"
  if (isHost) {
    role = await getHostRole(ctx, message.userId)
  }

  // プレイヤー情報を作成
  const playerInfo: PlayerInfo = {
    id: playerId,
    displayName: message.displayName,
    role,
    isHost,
    isConnected: true,
  }

  // セッションに追加
  ctx.sessions.set(playerId, {
    socket,
    info: playerInfo,
    userId: message.userId,
  })

  // ゲーム状態を初期化または更新
  initializeOrUpdateGameState(ctx, playerId, isHost)

  // 役割を自動割り当て
  assignRoles(ctx)

  // DBにセッション情報を保存
  await saveSessionToDB(ctx, playerId, playerInfo, message.userId)

  // 参加したプレイヤーに現在の状態を送信
  sendToPlayer(ctx, playerId, {
    type: "role_assigned",
    role: playerInfo.role,
  })

  // 全員に更新を通知
  broadcastPlayersUpdate(ctx)

  // 他のプレイヤーに参加通知
  broadcast(
    ctx,
    {
      type: "player_joined",
      player: playerInfo,
    },
    playerId,
  )

  // AI対戦モードで、最初の人間プレイヤーが参加した場合
  // AIプレイヤーを追加し、自動的にマッチングを終了する
  if (ctx.isAiGame && ctx.sessions.size === 1) {
    if (isHost && playerInfo.role === "detective") {
      await onAddAiPlayer("politician")
    } else if (isHost && playerInfo.role === "politician") {
      await onAddAiPlayer("detective")
    }
  }

  // 新規参加で切断タイマーをキャンセル（該当する役割の場合）
  if (!ctx.isAiGame) {
    await cancelTimerIfNeeded(ctx, playerInfo.role)
  }
}
