import { DurableObject } from "cloudflare:workers"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import type {
  AnswerMessage,
  CardSelectedMessage,
  ClientMessage,
  GameState,
  GuessMessage,
  JoinMessage,
  PlayerInfo,
  QuestionInfo,
  QuestionMessage,
  ServerMessage,
} from "../types/websocket"

// UUID v4形式のバリデーション用正規表現
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

interface PlayerSession {
  socket: WebSocket
  info: PlayerInfo
  userId: string // ユーザーの永続的なID
}

/**
 * GameRoom Durable Object
 * 政策探偵ゲームのルーム管理とWebSocket通信を担当
 */
export class GameRoom extends DurableObject {
  private sessions: Map<string, PlayerSession>
  private gameState: GameState | null
  private roomId: string

  constructor(ctx: DurableObjectState, env: CloudflareBindings) {
    super(ctx, env)
    this.sessions = new Map()
    this.gameState = null
    this.roomId = ""
  }

  async fetch(request: Request): Promise<Response> {
    // URLからルームIDを取得
    const url = new URL(request.url)
    const roomId = url.pathname.split("/").pop()
    if (roomId) {
      this.roomId = roomId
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

    // 一時的なプレイヤーIDを生成（接続時）
    const tempPlayerId = crypto.randomUUID()

    // メッセージハンドラーを設定
    server.addEventListener("message", async (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data as string) as ClientMessage
        await this.handleMessage(tempPlayerId, message, server)
      } catch (error) {
        this.sendError(
          server,
          `Failed to process message: ${error instanceof Error ? error.message : "Unknown error"}`,
        )
      }
    })

    // 接続が閉じられたときの処理
    server.addEventListener("close", () => {
      this.handleDisconnect(tempPlayerId)
    })

    // エラー時の処理
    server.addEventListener("error", () => {
      this.handleDisconnect(tempPlayerId)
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
  ): Promise<void> {
    switch (message.type) {
      case "join":
        await this.handleJoin(playerId, message, socket)
        break
      case "leave":
        this.handleDisconnect(playerId)
        break
      case "card_selected":
        await this.handleCardSelected(playerId, message)
        break
      case "question":
        await this.handleQuestion(playerId, message)
        break
      case "answer":
        await this.handleAnswer(playerId, message)
        break
      case "guess":
        await this.handleGuess(playerId, message)
        break
    }
  }

  /**
   * プレイヤーの参加を処理
   */
  private async handleJoin(
    playerId: string,
    message: JoinMessage,
    socket: WebSocket,
  ): Promise<void> {
    // userIdの形式を検証
    if (!message.userId || !UUID_REGEX.test(message.userId)) {
      this.sendError(socket, "無効なユーザーIDです")
      socket.close()
      return
    }

    // 同じuserIdを持つ既存のセッションを探す（再接続の場合）
    let existingSession: PlayerSession | null = null
    let existingPlayerId: string | null = null

    for (const [id, session] of this.sessions) {
      if (session.userId === message.userId) {
        existingSession = session
        existingPlayerId = id
        break
      }
    }

    // 再接続の場合
    if (existingSession && existingPlayerId) {
      // 古い接続を切断
      try {
        existingSession.socket.close()
      } catch {
        // Ignore
      }

      // セッション情報を更新（役割と表示名は維持）
      const updatedPlayerInfo: PlayerInfo = {
        ...existingSession.info,
        id: playerId, // 新しいプレイヤーIDを使用
        isConnected: true,
      }

      // 古いセッションを削除
      this.sessions.delete(existingPlayerId)

      // 新しいセッションを追加
      this.sessions.set(playerId, {
        socket,
        info: updatedPlayerInfo,
        userId: message.userId,
      })

      // ゲーム状態内のプレイヤーIDも更新
      if (this.gameState) {
        if (this.gameState.politicianPlayerId === existingPlayerId) {
          this.gameState.politicianPlayerId = playerId
        }
        this.gameState.detectivePlayerIds =
          this.gameState.detectivePlayerIds.map((id) =>
            id === existingPlayerId ? playerId : id,
          )
        this.gameState.spectatorPlayerIds =
          this.gameState.spectatorPlayerIds.map((id) =>
            id === existingPlayerId ? playerId : id,
          )
      }

      // DBのセッション情報を更新
      await this.updateSessionInDB(playerId, updatedPlayerInfo, message.userId)

      // 再接続したプレイヤーに役割を送信
      this.sendToPlayer(playerId, {
        type: "role_assigned",
        role: updatedPlayerInfo.role,
      })

      // 全員に更新を通知
      this.broadcastPlayersUpdate()

      // 他のプレイヤーに再参加通知
      this.broadcast(
        {
          type: "player_joined",
          player: updatedPlayerInfo,
        },
        playerId,
      )

      return
    }

    // 新規参加の場合
    // 同じ表示名の古い接続を削除（userIdが異なる場合）
    for (const [existingId, existingSession] of this.sessions) {
      if (
        existingSession.info.displayName === message.displayName &&
        existingSession.userId !== message.userId
      ) {
        // 古い接続を切断
        try {
          existingSession.socket.close()
        } catch {
          // Ignore
        }
        this.sessions.delete(existingId)
      }
    }

    // プレイヤー情報を作成
    const playerInfo: PlayerInfo = {
      id: playerId,
      displayName: message.displayName,
      role: "spectator", // 初期は観戦者
      isConnected: true,
    }

    // セッションに追加
    this.sessions.set(playerId, {
      socket,
      info: playerInfo,
      userId: message.userId,
    })

    // ゲーム状態を初期化または更新
    if (!this.gameState) {
      this.gameState = {
        gameId: crypto.randomUUID(),
        status: "waiting",
        detectivePlayerIds: [],
        spectatorPlayerIds: [playerId],
        questionsCount: 0,
        questions: [],
      }
    } else {
      this.gameState.spectatorPlayerIds.push(playerId)
    }

    // 役割を自動割り当て
    this.assignRoles()

    // DBにセッション情報を保存
    await this.saveSessionToDB(playerId, playerInfo, message.userId)

    // 参加したプレイヤーに現在の状態を送信
    this.sendToPlayer(playerId, {
      type: "role_assigned",
      role: playerInfo.role,
    })

    // 全員に更新を通知
    this.broadcastPlayersUpdate()

    // 他のプレイヤーに参加通知
    this.broadcast(
      {
        type: "player_joined",
        player: playerInfo,
      },
      playerId,
    )
  }

  /**
   * カード選択を処理
   */
  private async handleCardSelected(
    playerId: string,
    message: CardSelectedMessage,
  ): Promise<void> {
    const session = this.sessions.get(playerId)
    if (!session || session.info.role !== "politician") {
      this.sendError(session?.socket, "Only politician can select a card")
      return
    }

    if (!this.gameState) {
      this.sendError(session.socket, "Game not started")
      return
    }

    // ゲーム状態を更新
    this.gameState.selectedCardId = message.cardId
    this.gameState.status = "questioning"

    // 政治家にのみカードIDを通知（他のプレイヤーには通知しない）
    this.sendToPlayer(playerId, {
      type: "card_selected",
    })

    // 全員にゲーム開始を通知
    this.broadcast({
      type: "game_started",
      gameState: {
        ...this.gameState,
        selectedCardId: undefined, // カードIDは隠す
      },
    })
  }

  /**
   * 質問を処理
   */
  private async handleQuestion(
    playerId: string,
    message: QuestionMessage,
  ): Promise<void> {
    const session = this.sessions.get(playerId)
    if (!session || session.info.role !== "detective") {
      this.sendError(session?.socket, "Only detectives can ask questions")
      return
    }

    if (!this.gameState || this.gameState.status !== "questioning") {
      this.sendError(session.socket, "Cannot ask questions at this time")
      return
    }

    if (this.gameState.questionsCount >= 3) {
      this.sendError(session.socket, "Maximum questions reached")
      return
    }

    // 質問を作成
    const question: QuestionInfo = {
      id: crypto.randomUUID(),
      questionNumber: this.gameState.questionsCount + 1,
      questionText: message.questionText,
      askerPlayerId: playerId,
      askerDisplayName: session.info.displayName,
    }

    // ゲーム状態を更新
    this.gameState.questions.push(question)
    this.gameState.questionsCount++

    // 全員に質問を通知
    this.broadcast({
      type: "question",
      question,
    })
  }

  /**
   * 回答を処理
   */
  private async handleAnswer(
    playerId: string,
    message: AnswerMessage,
  ): Promise<void> {
    const session = this.sessions.get(playerId)
    if (!session || session.info.role !== "politician") {
      this.sendError(session?.socket, "Only politician can answer questions")
      return
    }

    if (!this.gameState) {
      this.sendError(session.socket, "Game not started")
      return
    }

    // 質問を検索
    const question = this.gameState.questions.find(
      (q) => q.id === message.questionId,
    )
    if (!question) {
      this.sendError(session.socket, "Question not found")
      return
    }

    if (question.answer) {
      this.sendError(session.socket, "Question already answered")
      return
    }

    // 回答を記録
    question.answer = message.answer
    question.answeredAt = new Date().toISOString()

    // 全員に回答を通知
    this.broadcast({
      type: "answer",
      questionId: message.questionId,
      answer: message.answer,
    })
  }

  /**
   * 推理を処理
   */
  private async handleGuess(
    playerId: string,
    message: GuessMessage,
  ): Promise<void> {
    const session = this.sessions.get(playerId)
    if (!session || session.info.role !== "detective") {
      this.sendError(session?.socket, "Only detectives can make a guess")
      return
    }

    if (!this.gameState || this.gameState.status !== "questioning") {
      this.sendError(session.socket, "Cannot guess at this time")
      return
    }

    if (!this.gameState.selectedCardId) {
      this.sendError(session.socket, "No card selected")
      return
    }

    // 結果を判定
    const isCorrect = message.cardId === this.gameState.selectedCardId
    this.gameState.result = isCorrect ? "detective_win" : "politician_win"
    this.gameState.guessedCardId = message.cardId
    this.gameState.status = "finished"

    // 全員に結果を通知
    this.broadcast({
      type: "game_finished",
      result: this.gameState.result,
      selectedCardId: this.gameState.selectedCardId,
      guessedCardId: message.cardId,
    })
  }

  /**
   * プレイヤーの切断を処理
   */
  private handleDisconnect(playerId: string): void {
    const session = this.sessions.get(playerId)
    if (!session) return

    // セッションから削除
    this.sessions.delete(playerId)

    // ゲーム状態から削除
    if (this.gameState) {
      if (this.gameState.politicianPlayerId === playerId) {
        this.gameState.politicianPlayerId = undefined
      }
      this.gameState.detectivePlayerIds =
        this.gameState.detectivePlayerIds.filter((id) => id !== playerId)
      this.gameState.spectatorPlayerIds =
        this.gameState.spectatorPlayerIds.filter((id) => id !== playerId)

      // 役割を再割り当て
      this.assignRoles()
    }

    // 他のプレイヤーに退出を通知
    this.broadcast({
      type: "player_left",
      playerId,
    })

    // プレイヤーリストを更新
    this.broadcastPlayersUpdate()
  }

  /**
   * 役割を自動割り当て
   */
  private assignRoles(): void {
    if (!this.gameState) return

    const allPlayerIds = Array.from(this.sessions.keys())

    // 政治家役がいない場合、最初のプレイヤーを政治家に
    if (!this.gameState.politicianPlayerId && allPlayerIds.length > 0) {
      this.gameState.politicianPlayerId = allPlayerIds[0]
      const session = this.sessions.get(allPlayerIds[0])
      if (session) {
        session.info.role = "politician"
      }
    }

    // 探偵役を割り当て（最大3人）
    this.gameState.detectivePlayerIds = []
    this.gameState.spectatorPlayerIds = []

    for (const playerId of allPlayerIds) {
      const session = this.sessions.get(playerId)
      if (!session) continue

      if (playerId === this.gameState.politicianPlayerId) {
        continue
      }

      if (this.gameState.detectivePlayerIds.length < 3) {
        this.gameState.detectivePlayerIds.push(playerId)
        session.info.role = "detective"
      } else {
        this.gameState.spectatorPlayerIds.push(playerId)
        session.info.role = "spectator"
      }
    }

    // 政治家が割り当てられていて、ゲームがwaiting状態の場合、card_selectionに移行
    if (
      this.gameState.politicianPlayerId &&
      this.gameState.status === "waiting"
    ) {
      this.gameState.status = "card_selection"
    }
  }

  /**
   * 全プレイヤーにメッセージをブロードキャスト
   */
  private broadcast(message: ServerMessage, excludePlayerId?: string): void {
    for (const [playerId, session] of this.sessions) {
      if (excludePlayerId && playerId === excludePlayerId) {
        continue
      }
      try {
        session.socket.send(JSON.stringify(message))
      } catch {
        // エラーが発生した場合は接続を削除
        this.sessions.delete(playerId)
      }
    }
  }

  /**
   * 特定のプレイヤーにメッセージを送信
   */
  private sendToPlayer(playerId: string, message: ServerMessage): void {
    const session = this.sessions.get(playerId)
    if (session) {
      try {
        session.socket.send(JSON.stringify(message))
      } catch {
        this.sessions.delete(playerId)
      }
    }
  }

  /**
   * エラーメッセージを送信
   */
  private sendError(socket: WebSocket | undefined, message: string): void {
    if (socket) {
      try {
        socket.send(
          JSON.stringify({
            type: "error",
            message,
          }),
        )
      } catch {
        // Ignore
      }
    }
  }

  /**
   * プレイヤーリスト更新を全員に送信
   */
  private broadcastPlayersUpdate(): void {
    if (!this.gameState) return

    const players: PlayerInfo[] = Array.from(this.sessions.values()).map(
      (session) => session.info,
    )

    this.broadcast({
      type: "players_update",
      players,
      gameState: this.gameState,
    })
  }

  /**
   * DBにセッション情報を保存
   */
  private async saveSessionToDB(
    playerId: string,
    playerInfo: PlayerInfo,
    userId: string,
  ): Promise<void> {
    try {
      const db = drizzle(this.env.policy_detective_db, { schema })

      await db.insert(schema.playerSessions).values({
        id: playerId,
        roomId: this.roomId,
        userId: userId,
        displayName: playerInfo.displayName,
        role: playerInfo.role,
        isConnected: true,
      })
    } catch (error) {
      console.error("Failed to save session to DB:", error)
    }
  }

  /**
   * DBのセッション情報を更新
   */
  private async updateSessionInDB(
    playerId: string,
    playerInfo: PlayerInfo,
    userId: string,
  ): Promise<void> {
    try {
      const db = drizzle(this.env.policy_detective_db, { schema })

      // 既存のセッション情報を削除
      await db
        .delete(schema.playerSessions)
        .where(eq(schema.playerSessions.userId, userId))

      // 新しいセッション情報を保存
      await db.insert(schema.playerSessions).values({
        id: playerId,
        roomId: this.roomId,
        userId: userId,
        displayName: playerInfo.displayName,
        role: playerInfo.role,
        isConnected: true,
      })
    } catch (error) {
      console.error("Failed to update session in DB:", error)
    }
  }
}
