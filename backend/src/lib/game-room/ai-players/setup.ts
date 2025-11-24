import type { PlayerInfo } from "../../../types/websocket"
import {
  handleAiCardSelection,
  handleAiDetectiveQuestion,
  handleAiDetectiveGuess,
  handleAiAnswer,
} from "../ai-player-manager"
import { forceStartMatchingEnd } from "../game-flow-manager"
import { broadcast, broadcastPlayersUpdate } from "../message-sender"
import { assignRoles } from "../role-manager"
import type { AutoStartCallback, GameRoomContext } from "../types"

/**
 * AI対戦モードの自動開始コールバックを作成
 * マッチング画面をスキップして自動的にゲームを開始
 * 切断タイマー発火時にも使用され、ゲーム状態に応じた適切な処理を行う
 */
export async function createAutoStartCallback(
  ctx: GameRoomContext,
): Promise<AutoStartCallback> {
  return async () => {
    if (!ctx.gameState) {
      console.error("[AUTO-START] No game state")
      return
    }

    try {
      const status = ctx.gameState.status

      switch (status) {
        case "matching":
          // マッチング中 → マッチング終了してカード選択フェーズに移行
          await forceStartMatchingEnd(ctx, async () => {
            await handleAiCardSelection(ctx, async () => {
              await handleAiDetectiveQuestion(ctx)
            })
          })
          break

        case "card_selecting":
          // カード選択中 → AIがカード選択
          await handleAiCardSelection(ctx, async () => {
            await handleAiDetectiveQuestion(ctx)
          })
          break

        case "questioning":
          // 質問フェーズ中 → AIが次のアクションを実行
          await handleAiContinueQuestioning(ctx)
          break

        default:
          console.log(
            `[AUTO-START] Game already in state: ${status}, no action needed`,
          )
      }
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
 * 質問フェーズでAIが次のアクションを実行
 * - AI探偵の場合: 未回答の質問があれば待機、なければ質問または推理
 * - AI政治家の場合: 未回答の質問に回答
 */
async function handleAiContinueQuestioning(
  ctx: GameRoomContext,
): Promise<void> {
  if (!ctx.gameState) return

  // 未回答の質問があるか確認
  const unansweredQuestion = ctx.gameState.questions.find((q) => !q.answer)

  if (ctx.aiPoliticianId && unansweredQuestion) {
    // AI政治家が未回答の質問に回答
    await handleAiAnswer(ctx, unansweredQuestion.id)
  } else if (ctx.aiDetectiveId) {
    // AI探偵が質問または推理
    if (ctx.gameState.questionsCount < 3) {
      await handleAiDetectiveQuestion(ctx)
    } else {
      await handleAiDetectiveGuess(ctx)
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
