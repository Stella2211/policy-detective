import { DurableObject } from "cloudflare:workers"
import {
  addAiDetective,
  addAiPolitician,
  handleAiAnswer,
  handleAiCardSelection,
  handleAiDetectiveGuess,
  handleAiDetectiveQuestion,
  updateRoomAiMode,
} from "../lib/game-room/ai-player-manager"
import { createAutoStartCallback } from "../lib/game-room/ai-players/setup"
import { handleChatMessage } from "../lib/game-room/chat-manager"
import {
  handleAnswer,
  handleCardSelected,
  handleGuess,
  handleQuestion,
  handleStartMatchingEnd,
} from "../lib/game-room/game-flow-manager"
import { handleMatchingTimeout } from "../lib/game-room/matching-timeout-manager"
import { broadcast, sendError } from "../lib/game-room/message-sender"
import { handleDisconnect, handleJoin } from "../lib/game-room/player-manager"
import type {
  DisconnectTimerInfo,
  GameRoomContext,
  MatchingTimeoutInfo,
  PlayerSession,
} from "../lib/game-room/types"
import type {
  AnswerMessage,
  CardSelectedMessage,
  ChatMessage,
  ClientMessage,
  GameState,
  GuessMessage,
  JoinMessage,
  QuestionMessage,
} from "../types/websocket"

/**
 * GameRoom Durable Object
 * 政策探偵ゲームのルーム管理とWebSocket通信を担当
 */
export class GameRoom extends DurableObject {
  private sessions: Map<string, PlayerSession>
  private gameState: GameState | null
  private roomId: string
  private isAiGame: boolean = false
  private aiPoliticianId: string | null = null
  private aiDetectiveId: string | null = null
  private disconnectTimerInfo: DisconnectTimerInfo | null = null
  private matchingTimeoutInfo: MatchingTimeoutInfo | null = null

  constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
    super(ctx, env)
    this.sessions = new Map()
    this.gameState = null
    this.roomId = ""
    this.disconnectTimerInfo = null
    this.matchingTimeoutInfo = null

    // Durable Objectが再起動した際、ストレージから状態を復元
    this.ctx.blockConcurrencyWhile(async () => {
      const timerInfo = await this.ctx.storage.get<DisconnectTimerInfo>(
        "disconnectTimerInfo",
      )
      if (timerInfo) {
        this.disconnectTimerInfo = timerInfo
      }

      const matchingTimeoutInfo =
        await this.ctx.storage.get<MatchingTimeoutInfo>("matchingTimeoutInfo")
      if (matchingTimeoutInfo) {
        this.matchingTimeoutInfo = matchingTimeoutInfo
      }

      const gameState = await this.ctx.storage.get<GameState>("gameState")
      if (gameState) {
        this.gameState = gameState
      }

      const isAiGame = await this.ctx.storage.get<boolean>("isAiGame")
      if (isAiGame !== undefined) {
        this.isAiGame = isAiGame
      }

      const aiPoliticianId =
        await this.ctx.storage.get<string>("aiPoliticianId")
      if (aiPoliticianId) {
        this.aiPoliticianId = aiPoliticianId
      }

      const aiDetectiveId = await this.ctx.storage.get<string>("aiDetectiveId")
      if (aiDetectiveId) {
        this.aiDetectiveId = aiDetectiveId
      }
    })
  }

  async fetch(request: Request): Promise<Response> {
    // URLからルームIDを取得
    const url = new URL(request.url)
    const pathname = url.pathname
    const roomId = pathname.split("/").pop()
    if (roomId && roomId !== "admin-disband") {
      this.roomId = roomId
    }

    // 管理者からの解散通知を処理
    if (pathname === "/admin-disband" && request.method === "POST") {
      return await this.handleAdminDisband()
    }

    // 管理者からのゲーム状態取得リクエストを処理
    if (pathname === "/admin-get-state" && request.method === "GET") {
      return new Response(JSON.stringify({ gameState: this.gameState }), {
        headers: { "Content-Type": "application/json" },
      })
    }

    // 質問履歴取得リクエストを処理（AI質問候補生成用）
    if (pathname === "/questions" && request.method === "GET") {
      const questions = this.gameState?.questions || []
      return new Response(JSON.stringify(questions), {
        headers: { "Content-Type": "application/json" },
      })
    }

    // WebSocketアップグレードのチェック
    const upgradeHeader = request.headers.get("Upgrade")
    if (!upgradeHeader || upgradeHeader !== "websocket") {
      return new Response("Expected Upgrade: websocket", { status: 426 })
    }

    // WebSocketペアを作成
    const webSocketPair = new WebSocketPair()
    const [client, server] = Object.values(webSocketPair)

    // サーバー側のWebSocketを受け入れる
    server.accept()

    // 接続元IPアドレスを取得
    const ipAddress =
      request.headers.get("CF-Connecting-IP") ||
      request.headers.get("X-Forwarded-For") ||
      null

    // playerIdを保持する変数（joinメッセージで設定される）
    let playerId: string | null = null

    // メッセージハンドラーを設定
    server.addEventListener("message", async (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data as string) as ClientMessage

        // joinメッセージの場合、userIdをplayerIdとして使用
        if (message.type === "join" && message.userId) {
          playerId = message.userId
        }

        // playerIdが設定されていない場合はエラー
        if (!playerId) {
          sendError(server, "Please send a join message first")
          return
        }

        await this.handleMessage(playerId, message, server, ipAddress)
      } catch (error) {
        console.error(
          `[WS-ERROR] Failed to process message from ${playerId || "unknown"}:`,
          error,
        )
        sendError(
          server,
          `Failed to process message: ${error instanceof Error ? error.message : "Unknown error"}`,
        )
      }
    })

    // 接続が閉じられたときの処理
    server.addEventListener("close", () => {
      if (playerId) {
        this.handleDisconnectWrapper(playerId)
      }
    })

    // エラー時の処理
    server.addEventListener("error", () => {
      if (playerId) {
        this.handleDisconnectWrapper(playerId)
      }
    })

    // クライアント側のWebSocketを返す
    return new Response(null, {
      status: 101,
      webSocket: client,
    })
  }

  /**
   * クライアントからのメッセージを処理
   */
  private async handleMessage(
    playerId: string,
    message: ClientMessage,
    socket: WebSocket,
    ipAddress: string | null,
  ): Promise<void> {
    const ctx = this.getContext()

    switch (message.type) {
      case "join":
        await handleJoin(
          ctx,
          playerId,
          message as JoinMessage,
          socket,
          ipAddress,
          async (role) => {
            // AI対戦モードの場合、マッチングを自動的に終了
            const autoStartCallback = await createAutoStartCallback(ctx)

            // プレイヤーの役職に応じて、対戦相手のAIを追加
            if (role === "politician") {
              // プレイヤーが政治家 → AI探偵を追加
              await addAiDetective(ctx, autoStartCallback)
            } else {
              // プレイヤーが探偵 → AI政治家を追加
              await addAiPolitician(ctx, autoStartCallback)
            }
          },
        )
        break
      case "leave":
        await this.handleDisconnectWrapper(playerId)
        break
      case "start_matching_end":
        await handleStartMatchingEnd(ctx, playerId, async () => {
          await handleAiCardSelection(ctx, async () => {
            await handleAiDetectiveQuestion(ctx)
          })
        })
        break
      case "card_selected":
        await handleCardSelected(
          ctx,
          playerId,
          message as CardSelectedMessage,
          async () => {
            await handleAiDetectiveQuestion(ctx)
          },
        )
        break
      case "question":
        await handleQuestion(
          ctx,
          playerId,
          message as QuestionMessage,
          async (questionId) => {
            await handleAiAnswer(ctx, questionId)
          },
        )
        break
      case "answer":
        await handleAnswer(
          ctx,
          playerId,
          message as AnswerMessage,
          async () => {
            if (ctx.gameState && ctx.gameState.questionsCount < 3) {
              await handleAiDetectiveQuestion(ctx)
            } else {
              await handleAiDetectiveGuess(ctx)
            }
          },
        )
        break
      case "guess":
        await handleGuess(ctx, playerId, message as GuessMessage)
        break
      case "chat_message":
        await handleChatMessage(ctx, playerId, message as ChatMessage)
        break
    }
  }

  /**
   * プレイヤーの切断を処理（ラッパー）
   */
  private async handleDisconnectWrapper(playerId: string): Promise<void> {
    const ctx = this.getContext()
    await handleDisconnect(ctx, playerId)
  }

  /**
   * Alarmが発火したときの処理
   * マッチングタイムアウト（1時間）または切断タイマー（5分）を処理
   */
  async alarm(): Promise<void> {
    const ctx = this.getContext()

    // マッチングタイムアウトをチェック
    const matchingTimeoutInfo = await this.ctx.storage.get<MatchingTimeoutInfo>(
      "matchingTimeoutInfo",
    )
    if (matchingTimeoutInfo) {
      await handleMatchingTimeout(ctx)
      this.matchingTimeoutInfo = null
      return
    }

    // 切断タイマーをチェック
    const timerInfo = await this.ctx.storage.get<DisconnectTimerInfo>(
      "disconnectTimerInfo",
    )
    if (!timerInfo) {
      return
    }

    // ゲーム状態をチェック
    if (!this.gameState || this.gameState.status === "finished") {
      this.disconnectTimerInfo = null
      await this.ctx.storage.delete("disconnectTimerInfo")
      return
    }

    // 既にAI対戦モードの場合は何もしない
    if (this.isAiGame) {
      this.disconnectTimerInfo = null
      await this.ctx.storage.delete("disconnectTimerInfo")
      return
    }

    // 自動スタートコールバック（マッチングを自動的に終了）
    const autoStartCallback = await createAutoStartCallback(ctx)

    // 役割に応じてAIを追加
    try {
      if (
        timerInfo.role === "politician" &&
        !this.gameState.politicianPlayerId
      ) {
        this.isAiGame = true
        await addAiPolitician(ctx, autoStartCallback)
        await updateRoomAiMode(ctx, true)
        // AI追加成功をブロードキャスト
        broadcast(ctx, {
          type: "room_converted_to_ai",
          addedRole: timerInfo.role,
        })
      } else if (
        timerInfo.role === "detective" &&
        this.gameState.detectivePlayerIds.length === 0
      ) {
        this.isAiGame = true
        await addAiDetective(ctx, autoStartCallback)
        await updateRoomAiMode(ctx, true)
        // AI追加成功をブロードキャスト
        broadcast(ctx, {
          type: "room_converted_to_ai",
          addedRole: timerInfo.role,
        })
      }
    } catch (error) {
      console.error("[DISCONNECT-TIMER] Failed to add AI player:", error)
      // AI追加に失敗した場合は、isAiGameフラグを元に戻す
      this.isAiGame = false
    }

    // タイマー情報をクリア
    this.disconnectTimerInfo = null
    await this.ctx.storage.delete("disconnectTimerInfo")
  }

  /**
   * 管理者からの解散通知を処理
   * すべての接続中プレイヤーに解散メッセージを送信
   */
  private async handleAdminDisband(): Promise<Response> {
    const ctx = this.getContext()

    // すべてのプレイヤーに解散通知を送信
    for (const [playerId, session] of ctx.sessions) {
      if (session.socket.readyState === WebSocket.OPEN) {
        try {
          session.socket.send(
            JSON.stringify({
              type: "room_disbanded",
              reason: "admin",
              message: "管理者によってルームが解散されました",
            }),
          )
          // WebSocketを閉じる
          session.socket.close(1000, "Room disbanded by admin")
        } catch (error) {
          console.error(
            `Failed to send disband message to player ${playerId}:`,
            error,
          )
        }
      }
    }

    // セッションをクリア
    ctx.sessions.clear()

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  }

  /**
   * GameRoomContextを取得
   */
  private getContext(): GameRoomContext {
    return {
      roomId: this.roomId,
      sessions: this.sessions,
      gameState: this.gameState,
      isAiGame: this.isAiGame,
      aiPoliticianId: this.aiPoliticianId,
      aiDetectiveId: this.aiDetectiveId,
      disconnectTimerInfo: this.disconnectTimerInfo,
      matchingTimeoutInfo: this.matchingTimeoutInfo,
      env: this.env,
      ctx: this.ctx,
      setGameState: (gameState: GameState | null) => {
        this.gameState = gameState
      },
      setIsAiGame: (isAiGame: boolean) => {
        this.isAiGame = isAiGame
      },
      setAiPoliticianId: (id: string | null) => {
        this.aiPoliticianId = id
      },
      setAiDetectiveId: (id: string | null) => {
        this.aiDetectiveId = id
      },
      persistGameState: async () => {
        if (this.gameState) {
          await this.ctx.storage.put("gameState", this.gameState)
        }
        await this.ctx.storage.put("isAiGame", this.isAiGame)
        if (this.aiPoliticianId) {
          await this.ctx.storage.put("aiPoliticianId", this.aiPoliticianId)
        }
        if (this.aiDetectiveId) {
          await this.ctx.storage.put("aiDetectiveId", this.aiDetectiveId)
        }
      },
    }
  }
}
