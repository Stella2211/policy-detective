import type { PlayerInfo } from "../../../types/websocket"
import type { AutoStartCallback, GameRoomContext } from "../types"
import { assignRoles } from "../role-manager"
import { broadcast, broadcastPlayersUpdate } from "../message-sender"
import {
  handleAiCardSelection,
  handleAiDetectiveQuestion,
} from "../ai-player-manager"
import { handleStartMatchingEnd } from "../game-flow-manager"

/**
 * AI対戦モードの自動開始コールバックを作成
 * マッチング画面をスキップして自動的にゲームを開始
 */
export async function createAutoStartCallback(
  ctx: GameRoomContext,
): Promise<AutoStartCallback> {
  return async () => {
    // 状態が変更されていないか再確認（競合状態の回避）
    if (ctx.gameState?.status !== "matching") {
      console.warn(
        "[AUTO-START] Game state changed before auto-start could execute",
      )
      return
    }

    // 政治家プレイヤーID（ホストプレイヤー）を取得
    const hostPlayer = Array.from(ctx.sessions.values()).find(
      (s) => s.info.isHost,
    )

    if (!hostPlayer) {
      console.error("[AUTO-START] Host player not found")
      broadcast(ctx, {
        type: "error",
        message: "ホストプレイヤーが見つかりませんでした",
      })
      return
    }

    try {
      await handleStartMatchingEnd(ctx, hostPlayer.info.id, async () => {
        await handleAiCardSelection(ctx, async () => {
          await handleAiDetectiveQuestion(ctx)
        })
      })
    } catch (error) {
      console.error("[AUTO-START] Failed to auto-start game:", error)
      broadcast(ctx, {
        type: "error",
        message: "ゲームの自動開始に失敗しました",
      })
    }
  }
}

/**
 * AI政治家を追加
 */
export async function addAiPolitician(
  ctx: GameRoomContext,
  onAutoStart?: AutoStartCallback,
): Promise<void> {
  const aiPlayerId = crypto.randomUUID()
  ctx.setAiPoliticianId(aiPlayerId)
  // コンテキストオブジェクトのプロパティも直接更新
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
    ipAddress: null, // AIプレイヤーにはIPアドレスなし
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
    try {
      await onAutoStart()
    } catch (error) {
      console.error("[AI-POLITICIAN] Failed to execute auto-start:", error)
      // エラーは既にcreateAutoStartCallback内で処理されているため、ここでは再スローしない
    }
  }
}

/**
 * AI探偵を追加
 */
export async function addAiDetective(
  ctx: GameRoomContext,
  onAutoStart?: AutoStartCallback,
): Promise<void> {
  const aiPlayerId = crypto.randomUUID()
  ctx.setAiDetectiveId(aiPlayerId)
  // コンテキストオブジェクトのプロパティも直接更新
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
    ipAddress: null, // AIプレイヤーにはIPアドレスなし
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
    try {
      await onAutoStart()
    } catch (error) {
      console.error("[AI-DETECTIVE] Failed to execute auto-start:", error)
      // エラーは既にcreateAutoStartCallback内で処理されているため、ここでは再スローしない
    }
  }
}
