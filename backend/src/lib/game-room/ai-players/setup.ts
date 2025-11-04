import type { PlayerInfo } from "../../../types/websocket"
import type { GameRoomContext } from "../types"
import { assignRoles } from "../role-manager"
import { broadcast, broadcastPlayersUpdate } from "../message-sender"

/**
 * AI政治家を追加
 */
export async function addAiPolitician(
  ctx: GameRoomContext,
  onAutoStart?: () => Promise<void>,
): Promise<void> {
  const aiPlayerId = crypto.randomUUID()
  ctx.aiPoliticianId = aiPlayerId

  // AI政治家のプレイヤー情報を作成
  const aiPlayerInfo: PlayerInfo = {
    id: aiPlayerId,
    displayName: "AI政治家",
    role: "politician",
    isHost: false,
    isConnected: true,
  }

  // WebSocketなしでセッションに追加（AIはダミーソケット）
  const dummySocket = {} as WebSocket
  ctx.sessions.set(aiPlayerId, {
    socket: dummySocket,
    info: aiPlayerInfo,
    userId: `ai-politician-${aiPlayerId}`,
  })

  // ゲーム状態を更新
  if (ctx.gameState) {
    ctx.gameState.politicianPlayerId = aiPlayerId
  }

  // 役割を再割り当て
  assignRoles(ctx)

  // 全員に通知
  broadcast(ctx, {
    type: "player_joined",
    player: aiPlayerInfo,
  })

  broadcastPlayersUpdate(ctx)

  // AI対戦モードの場合、自動的にマッチングを終了
  if (onAutoStart) {
    await onAutoStart()
  }
}

/**
 * AI探偵を追加
 */
export async function addAiDetective(
  ctx: GameRoomContext,
  onAutoStart?: () => Promise<void>,
): Promise<void> {
  const aiPlayerId = crypto.randomUUID()
  ctx.aiDetectiveId = aiPlayerId

  // AI探偵のプレイヤー情報を作成
  const aiPlayerInfo: PlayerInfo = {
    id: aiPlayerId,
    displayName: "AI探偵",
    role: "detective",
    isHost: false,
    isConnected: true,
  }

  // WebSocketなしでセッションに追加（AIはダミーソケット）
  const dummySocket = {} as WebSocket
  ctx.sessions.set(aiPlayerId, {
    socket: dummySocket,
    info: aiPlayerInfo,
    userId: `ai-detective-${aiPlayerId}`,
  })

  // 役割を再割り当て
  assignRoles(ctx)

  // 全員に通知
  broadcast(ctx, {
    type: "player_joined",
    player: aiPlayerInfo,
  })

  broadcastPlayersUpdate(ctx)

  // AI対戦モードの場合、自動的にマッチングを終了
  if (onAutoStart) {
    await onAutoStart()
  }
}
