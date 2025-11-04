import { DurableObject } from "cloudflare:workers"
import { and, eq, sql } from "drizzle-orm"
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

interface DisconnectTimerInfo {
  role: "politician" | "detective"
  scheduledAt: number
}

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
  private isAiGame: boolean = false
  private aiPoliticianId: string | null = null
  private aiDetectiveId: string | null = null
  private disconnectTimerInfo: DisconnectTimerInfo | null = null

  constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
    super(ctx, env)
    this.sessions = new Map()
    this.gameState = null
    this.roomId = ""
    this.disconnectTimerInfo = null

    // Durable Objectが再起動した際、ストレージからタイマー情報を復元
    this.ctx.blockConcurrencyWhile(async () => {
      const timerInfo = await this.ctx.storage.get<DisconnectTimerInfo>(
        "disconnectTimerInfo",
      )
      if (timerInfo) {
        this.disconnectTimerInfo = timerInfo
        console.log(
          `[INIT] Restored disconnect timer info for ${timerInfo.role}`,
        )
      }
    })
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
    console.log(
      `[WS-CONNECT] New WebSocket connection: tempPlayerId=${tempPlayerId}`,
    )

    // メッセージハンドラーを設定
    server.addEventListener("message", async (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data as string) as ClientMessage
        console.log(
          `[WS-MESSAGE] Received message from ${tempPlayerId}:`,
          message.type,
        )
        await this.handleMessage(tempPlayerId, message, server)
      } catch (error) {
        console.error(
          `[WS-ERROR] Failed to process message from ${tempPlayerId}:`,
          error,
        )
        this.sendError(
          server,
          `Failed to process message: ${error instanceof Error ? error.message : "Unknown error"}`,
        )
      }
    })

    // 接続が閉じられたときの処理
    server.addEventListener("close", () => {
      console.log(`[WS-CLOSE] WebSocket closed: tempPlayerId=${tempPlayerId}`)
      this.handleDisconnect(tempPlayerId)
    })

    // エラー時の処理
    server.addEventListener("error", () => {
      console.log(
        `[WS-ERROR-EVENT] WebSocket error: tempPlayerId=${tempPlayerId}`,
      )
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
      case "start_matching_end":
        await this.handleStartMatchingEnd(playerId)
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
    console.log(
      `[JOIN] Player joining - playerId=${playerId}, userId=${message.userId}, displayName=${message.displayName}`,
    )
    console.log(`[JOIN] Current sessions count: ${this.sessions.size}`)

    // userIdの形式を検証
    if (!message.userId || !UUID_REGEX.test(message.userId)) {
      console.log(`[JOIN-ERROR] Invalid userId: ${message.userId}`)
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
        console.log(
          `[JOIN] Found existing session for userId=${message.userId}, existingPlayerId=${existingPlayerId}`,
        )
        break
      }
    }

    // 再接続の場合
    if (existingSession && existingPlayerId) {
      console.log(`[JOIN] Handling reconnection for userId=${message.userId}`)
      // 古い接続を切断
      try {
        console.log(
          `[JOIN] Closing old socket for existingPlayerId=${existingPlayerId}`,
        )
        existingSession.socket.close()
      } catch (e) {
        console.error(`[JOIN-ERROR] Failed to close old socket:`, e)
      }

      // セッション情報を更新（役割、表示名、isHostは維持）
      const updatedPlayerInfo: PlayerInfo = {
        ...existingSession.info,
        id: playerId, // 新しいプレイヤーIDを使用
        isHost: existingSession.info.isHost, // isHostフラグを維持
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

      // 切断タイマーをキャンセル（該当する役割の場合）
      if (this.disconnectTimerInfo) {
        const shouldCancel =
          (this.disconnectTimerInfo.role === "politician" &&
            updatedPlayerInfo.role === "politician") ||
          (this.disconnectTimerInfo.role === "detective" &&
            updatedPlayerInfo.role === "detective")

        if (shouldCancel) {
          console.log(
            `[JOIN] Canceling disconnect timer due to ${updatedPlayerInfo.role} reconnection`,
          )
          await this.cancelDisconnectTimer()
        }
      }

      return
    }

    // 新規参加の場合
    console.log(
      `[JOIN] Handling new join for displayName=${message.displayName}, userId=${message.userId}`,
    )
    // 同じ表示名の古い接続を削除（userIdが異なる場合）
    const toRemove: string[] = []
    for (const [existingId, existingSession] of this.sessions) {
      if (
        existingSession.info.displayName === message.displayName &&
        existingSession.userId !== message.userId
      ) {
        console.log(
          `[JOIN] Found duplicate displayName, closing old session: existingId=${existingId}, displayName=${existingSession.info.displayName}`,
        )
        // 古い接続を切断
        try {
          existingSession.socket.close()
        } catch (e) {
          console.error(`[JOIN-ERROR] Failed to close duplicate session:`, e)
        }
        toRemove.push(existingId)
      }
    }

    // イテレーション後に削除
    console.log(`[JOIN] Removing ${toRemove.length} duplicate sessions`)
    for (const id of toRemove) {
      this.sessions.delete(id)
    }

    // DBから部屋情報を取得してホストプレイヤーとAI対戦モードを判定
    const db = drizzle(this.env.policy_detective_db, { schema })
    const room = await db
      .select()
      .from(schema.rooms)
      .where(eq(schema.rooms.id, this.roomId))
      .limit(1)

    const isHost = room.length > 0 && room[0].hostPlayerId === message.userId

    // AI対戦モードを設定（初回のみ）
    if (room.length > 0 && this.sessions.size === 0) {
      this.isAiGame = room[0].isAiGame ?? false
      console.log(`[JOIN] AI Game Mode: ${this.isAiGame}`)
    }

    // 既存のDBセッションからroleを取得（ホストの場合）
    let role: "politician" | "detective" | "spectator" = "spectator"
    if (isHost) {
      const existingDbSession = await db
        .select()
        .from(schema.playerSessions)
        .where(
          and(
            eq(schema.playerSessions.userId, message.userId),
            eq(schema.playerSessions.roomId, this.roomId),
          ),
        )
        .limit(1)

      if (existingDbSession.length > 0) {
        const dbRole = existingDbSession[0].role
        if (
          dbRole === "politician" ||
          dbRole === "detective" ||
          dbRole === "spectator"
        ) {
          role = dbRole
          console.log(`[JOIN] Using existing role from DB: ${role}`)
        } else {
          role = "politician" // デフォルトは政治家
        }
      } else {
        role = "politician" // デフォルトは政治家
      }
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
    this.sessions.set(playerId, {
      socket,
      info: playerInfo,
      userId: message.userId,
    })
    console.log(
      `[JOIN] Session added for playerId=${playerId}, total sessions: ${this.sessions.size}`,
    )

    // ゲーム状態を初期化または更新
    if (!this.gameState) {
      this.gameState = {
        gameId: crypto.randomUUID(),
        status: "matching",
        politicianPlayerId: isHost ? playerId : undefined,
        detectivePlayerIds: [],
        spectatorPlayerIds: isHost ? [] : [playerId],
        questionsCount: 0,
        questions: [],
      }
      console.log(`[JOIN] Game state initialized`)
    } else {
      if (isHost) {
        this.gameState.politicianPlayerId = playerId
        console.log(`[JOIN] Host added as politician`)
      } else {
        this.gameState.spectatorPlayerIds.push(playerId)
        console.log(`[JOIN] Player added as spectator`)
      }
    }

    // 役割を自動割り当て
    console.log(`[JOIN] Assigning roles...`)
    this.assignRoles()
    console.log(
      `[JOIN] Roles assigned - detectives: ${this.gameState.detectivePlayerIds.length}, spectators: ${this.gameState.spectatorPlayerIds.length}`,
    )

    // DBにセッション情報を保存
    await this.saveSessionToDB(playerId, playerInfo, message.userId)

    // 参加したプレイヤーに現在の状態を送信
    console.log(
      `[JOIN] Sending role_assigned to playerId=${playerId}, role=${playerInfo.role}`,
    )
    this.sendToPlayer(playerId, {
      type: "role_assigned",
      role: playerInfo.role,
    })

    // 全員に更新を通知
    console.log(`[JOIN] Broadcasting players update...`)
    this.broadcastPlayersUpdate()

    // 他のプレイヤーに参加通知
    console.log(`[JOIN] Broadcasting player_joined...`)
    this.broadcast(
      {
        type: "player_joined",
        player: playerInfo,
      },
      playerId,
    )
    console.log(
      `[JOIN] Player successfully joined: displayName=${playerInfo.displayName}, role=${playerInfo.role}`,
    )

    // AI対戦モードで、最初の人間プレイヤーが参加した場合
    if (this.isAiGame && this.sessions.size === 1) {
      if (isHost && playerInfo.role === "detective") {
        // 探偵役ホスト → AI政治家を追加
        console.log(`[JOIN] Adding AI politician for AI game mode`)
        await this.addAiPolitician()
      } else if (isHost && playerInfo.role === "politician") {
        // 政治家役ホスト → AI探偵を追加
        console.log(`[JOIN] Adding AI detective for AI game mode`)
        await this.addAiDetective()
      }
    }

    // 新規参加で切断タイマーをキャンセル（該当する役割の場合）
    if (this.disconnectTimerInfo && !this.isAiGame) {
      const shouldCancel =
        (this.disconnectTimerInfo.role === "politician" &&
          playerInfo.role === "politician") ||
        (this.disconnectTimerInfo.role === "detective" &&
          playerInfo.role === "detective")

      if (shouldCancel) {
        console.log(
          `[JOIN] Canceling disconnect timer due to new ${playerInfo.role} joining`,
        )
        await this.cancelDisconnectTimer()
      }
    }
  }

  /**
   * マッチング終了を処理
   */
  private async handleStartMatchingEnd(playerId: string): Promise<void> {
    const session = this.sessions.get(playerId)
    if (!session || !session.info.isHost) {
      this.sendError(session?.socket, "Only host can end matching")
      return
    }

    if (!this.gameState || this.gameState.status !== "matching") {
      this.sendError(session.socket, "Not in matching phase")
      return
    }

    // 探偵が1人以上参加しているか確認
    if (this.gameState.detectivePlayerIds.length === 0) {
      this.sendError(session.socket, "At least one detective is required")
      return
    }

    // ゲーム状態をカード選択段階に移行
    this.gameState.status = "card_selecting"

    // 全員にマッチング終了を通知
    this.broadcast({
      type: "matching_ended",
    })

    // 政治家以外にカード選択待ちメッセージを送信
    for (const [id] of this.sessions) {
      if (id !== playerId) {
        this.sendToPlayer(id, {
          type: "waiting_card_selection",
          message: "政治家がカードを選択中です。お待ちください……",
        })
      }
    }

    // プレイヤーリストを更新
    this.broadcastPlayersUpdate()

    // AI対戦モードの場合、AI政治家が自動的にカードを選択
    if (this.isAiGame && this.aiPoliticianId) {
      console.log(`[AI] AI politician will select a card automatically`)
      await this.handleAiCardSelection()
    }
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

    // AI探偵がいる場合、最初の質問を自動的に開始
    if (this.aiDetectiveId) {
      console.log(`[AI] AI detective will start asking questions`)
      await this.handleAiDetectiveQuestion()
    }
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

    // AI対戦モードの場合、AI政治家が自動回答
    if (this.isAiGame && this.aiPoliticianId) {
      console.log(`[AI] AI politician will answer question: ${question.id}`)
      await this.handleAiAnswer(question.id)
    }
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

    // AI対戦モードで、AI探偵がいる場合は自動質問または推理
    if (this.isAiGame && this.aiDetectiveId && this.gameState) {
      console.log(
        `[AI] Checking if AI detective should act. Questions count: ${this.gameState.questionsCount}`,
      )

      if (this.gameState.questionsCount < 3) {
        // まだ質問できる場合は次の質問を生成
        console.log(`[AI] AI detective will ask next question`)
        await this.handleAiDetectiveQuestion()
      } else {
        // 3回の質問が終わったら推理を実行
        console.log(`[AI] AI detective will make a guess`)
        await this.handleAiDetectiveGuess()
      }
    }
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
  private async handleDisconnect(playerId: string): Promise<void> {
    console.log(`[DISCONNECT] Handling disconnect for playerId=${playerId}`)
    const session = this.sessions.get(playerId)
    if (!session) {
      console.log(`[DISCONNECT] No session found for playerId=${playerId}`)
      return
    }

    console.log(
      `[DISCONNECT] Disconnecting user: displayName=${session.info.displayName}, userId=${session.userId}, role=${session.info.role}`,
    )

    const disconnectedRole = session.info.role

    // セッションから削除
    this.sessions.delete(playerId)
    console.log(
      `[DISCONNECT] Session deleted. Remaining sessions: ${this.sessions.size}`,
    )

    // ゲーム状態から削除
    if (this.gameState) {
      if (this.gameState.politicianPlayerId === playerId) {
        console.log(`[DISCONNECT] Politician disconnected`)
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

    // 切断タイマーのチェック（AI対戦モードでない & ゲーム終了していない場合のみ）
    if (
      !this.isAiGame &&
      this.gameState &&
      this.gameState.status !== "finished"
    ) {
      await this.checkAndScheduleDisconnectTimer(disconnectedRole)
    }
  }

  /**
   * 切断タイマーのチェックとスケジュール
   */
  private async checkAndScheduleDisconnectTimer(
    disconnectedRole: PlayerRole,
  ): Promise<void> {
    if (!this.gameState) return

    // 政治家が切断した場合
    if (
      disconnectedRole === "politician" &&
      !this.gameState.politicianPlayerId
    ) {
      console.log("[DISCONNECT] Politician is gone, scheduling AI replacement")
      await this.scheduleAiReplacement("politician")
      return
    }

    // 全探偵が切断した場合
    if (
      disconnectedRole === "detective" &&
      this.gameState.detectivePlayerIds.length === 0
    ) {
      console.log(
        "[DISCONNECT] All detectives are gone, scheduling AI replacement",
      )
      await this.scheduleAiReplacement("detective")
      return
    }
  }

  /**
   * AI置換のスケジュール（5分後）
   */
  private async scheduleAiReplacement(
    role: "politician" | "detective",
  ): Promise<void> {
    // 既存のタイマーを上書き（setAlarmは自動的に既存アラームを置き換える）
    if (this.disconnectTimerInfo) {
      console.log(
        `[DISCONNECT-TIMER] Replacing existing timer for ${this.disconnectTimerInfo.role} with new timer for ${role}`,
      )
    }

    const scheduledAt = Date.now()
    this.disconnectTimerInfo = {
      role,
      scheduledAt,
    }

    try {
      // Durable Objects Alarmを設定（5分後）
      const alarmTime = scheduledAt + 5 * 60 * 1000
      await this.ctx.storage.setAlarm(alarmTime)

      // ストレージに情報を保存
      await this.ctx.storage.put("disconnectTimerInfo", this.disconnectTimerInfo)

      console.log(
        `[DISCONNECT-TIMER] Scheduled AI replacement for ${role} in 5 minutes`,
      )

      // 他のプレイヤーに通知
      this.broadcast({
        type: "disconnect_timer_started",
        role,
        waitTimeSeconds: 300, // 5分 = 300秒
      })
    } catch (error) {
      console.error("[DISCONNECT-TIMER] Failed to schedule AI replacement:", error)
      // タイマー情報をクリア
      this.disconnectTimerInfo = null
    }
  }

  /**
   * 切断タイマーのキャンセル
   */
  private async cancelDisconnectTimer(): Promise<void> {
    if (!this.disconnectTimerInfo) return

    console.log(
      `[DISCONNECT-TIMER] Canceling timer for ${this.disconnectTimerInfo.role}`,
    )

    this.disconnectTimerInfo = null
    await this.ctx.storage.delete("disconnectTimerInfo")
    await this.ctx.storage.deleteAlarm()

    // 他のプレイヤーに通知
    this.broadcast({
      type: "disconnect_timer_canceled",
    })
  }

  /**
   * Alarmが発火したときの処理（5分後）
   */
  async alarm(): Promise<void> {
    console.log("[DISCONNECT-TIMER] Alarm fired")

    // ストレージから情報を取得
    const timerInfo =
      await this.ctx.storage.get<DisconnectTimerInfo>("disconnectTimerInfo")
    if (!timerInfo) {
      console.log("[DISCONNECT-TIMER] No timer info found")
      return
    }

    // ゲーム状態をチェック
    if (!this.gameState || this.gameState.status === "finished") {
      console.log("[DISCONNECT-TIMER] Game is finished or not started")
      this.disconnectTimerInfo = null
      await this.ctx.storage.delete("disconnectTimerInfo")
      return
    }

    // 既にAI対戦モードの場合は何もしない
    if (this.isAiGame) {
      console.log("[DISCONNECT-TIMER] Already in AI mode")
      this.disconnectTimerInfo = null
      await this.ctx.storage.delete("disconnectTimerInfo")
      return
    }

    // 役割に応じてAIを追加
    try {
      if (timerInfo.role === "politician" && !this.gameState.politicianPlayerId) {
        console.log("[DISCONNECT-TIMER] Adding AI politician")
        this.isAiGame = true
        await this.addAiPolitician()

        // DBを更新してAI対戦モードに変換
        await this.updateRoomAiMode(true)

        // 全員に通知
        this.broadcast({
          type: "room_converted_to_ai",
          addedRole: "politician",
        })
      } else if (
        timerInfo.role === "detective" &&
        this.gameState.detectivePlayerIds.length === 0
      ) {
        console.log("[DISCONNECT-TIMER] Adding AI detective")
        this.isAiGame = true
        await this.addAiDetective()

        // DBを更新してAI対戦モードに変換
        await this.updateRoomAiMode(true)

        // 全員に通知
        this.broadcast({
          type: "room_converted_to_ai",
          addedRole: "detective",
        })
      } else {
        console.log(
          "[DISCONNECT-TIMER] Player reconnected, no need to add AI",
        )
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
   * 役割を自動割り当て
   */
  private assignRoles(): void {
    if (!this.gameState) return

    const allPlayerIds = Array.from(this.sessions.keys())
    console.log(
      `[ASSIGN_ROLES] Starting role assignment, ${allPlayerIds.length} players total`,
    )

    // 探偵役を割り当て（最大3人）
    this.gameState.detectivePlayerIds = []
    this.gameState.spectatorPlayerIds = []

    for (const playerId of allPlayerIds) {
      const session = this.sessions.get(playerId)
      if (!session) continue

      console.log(
        `[ASSIGN_ROLES] Processing playerId=${playerId}, role=${session.info.role}, isHost=${session.info.isHost}, politicianPlayerId=${this.gameState.politicianPlayerId}`,
      )

      // 政治家プレイヤーはスキップ（ホストかどうかに関係なく）
      if (playerId === this.gameState.politicianPlayerId) {
        console.log(`[ASSIGN_ROLES] Skipping politician playerId=${playerId}`)
        continue
      }

      // 探偵役として明示的に設定されているプレイヤー（ホスト含む）
      if (session.info.role === "detective") {
        if (this.gameState.detectivePlayerIds.length < 3) {
          this.gameState.detectivePlayerIds.push(playerId)
          console.log(`[ASSIGN_ROLES] Added detective playerId=${playerId}`)
        } else {
          // 探偵が満員の場合は観戦者に
          this.gameState.spectatorPlayerIds.push(playerId)
          session.info.role = "spectator"
          console.log(
            `[ASSIGN_ROLES] Detective slots full, added as spectator playerId=${playerId}`,
          )
        }
      } else if (session.info.role === "spectator") {
        // 既に観戦者として設定されている
        this.gameState.spectatorPlayerIds.push(playerId)
        console.log(`[ASSIGN_ROLES] Added spectator playerId=${playerId}`)
      } else {
        // 役割が未設定の場合は探偵または観戦者を割り当て
        if (this.gameState.detectivePlayerIds.length < 3) {
          this.gameState.detectivePlayerIds.push(playerId)
          session.info.role = "detective"
          console.log(
            `[ASSIGN_ROLES] Auto-assigned detective playerId=${playerId}`,
          )
        } else {
          this.gameState.spectatorPlayerIds.push(playerId)
          session.info.role = "spectator"
          console.log(
            `[ASSIGN_ROLES] Auto-assigned spectator playerId=${playerId}`,
          )
        }
      }
    }

    console.log(
      `[ASSIGN_ROLES] Finished - detectives: ${this.gameState.detectivePlayerIds.length}, spectators: ${this.gameState.spectatorPlayerIds.length}`,
    )
    // 注意: ステータスは自動遷移しない（政治家がマッチング終了ボタンを押すまで待つ）
  }

  /**
   * 全プレイヤーにメッセージをブロードキャスト
   */
  private broadcast(message: ServerMessage, excludePlayerId?: string): void {
    const disconnectedPlayerIds: string[] = []

    for (const [playerId, session] of this.sessions) {
      if (excludePlayerId && playerId === excludePlayerId) {
        continue
      }

      // WebSocketが完全に閉じている場合のみ切断と判断
      if (
        session.socket.readyState === WebSocket.CLOSED ||
        session.socket.readyState === WebSocket.CLOSING
      ) {
        disconnectedPlayerIds.push(playerId)
        continue
      }

      // OPEN状態でない場合（CONNECTING等）はスキップ
      if (session.socket.readyState !== WebSocket.OPEN) {
        continue
      }

      try {
        session.socket.send(JSON.stringify(message))
      } catch (error) {
        // エラーが発生した場合は後で削除
        console.error(`Failed to send message to player ${playerId}:`, error)
        disconnectedPlayerIds.push(playerId)
      }
    }

    // イテレーション後に切断されたセッションを削除
    for (const playerId of disconnectedPlayerIds) {
      this.handleDisconnect(playerId)
    }
  }

  /**
   * 特定のプレイヤーにメッセージを送信
   */
  private sendToPlayer(playerId: string, message: ServerMessage): void {
    const session = this.sessions.get(playerId)
    if (!session) return

    // WebSocketが完全に閉じている場合のみ切断と判断
    if (
      session.socket.readyState === WebSocket.CLOSED ||
      session.socket.readyState === WebSocket.CLOSING
    ) {
      this.handleDisconnect(playerId)
      return
    }

    // OPEN状態でない場合（CONNECTING等）はスキップ
    if (session.socket.readyState !== WebSocket.OPEN) {
      return
    }

    try {
      session.socket.send(JSON.stringify(message))
    } catch (error) {
      console.error(`Failed to send message to player ${playerId}:`, error)
      this.handleDisconnect(playerId)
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
        isHost: playerInfo.isHost,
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
        isHost: playerInfo.isHost,
        isConnected: true,
      })
    } catch (error) {
      console.error("Failed to update session in DB:", error)
    }
  }

  /**
   * DBのルームのAI対戦モードフラグを更新
   */
  private async updateRoomAiMode(isAiGame: boolean): Promise<void> {
    try {
      const db = drizzle(this.env.policy_detective_db, { schema })

      await db
        .update(schema.rooms)
        .set({ isAiGame })
        .where(eq(schema.rooms.id, this.roomId))

      console.log(`[DB] Room AI mode updated: ${isAiGame}`)
    } catch (error) {
      console.error("Failed to update room AI mode in DB:", error)
    }
  }

  /**
   * AI政治家を追加
   */
  private async addAiPolitician(): Promise<void> {
    const aiPlayerId = crypto.randomUUID()
    this.aiPoliticianId = aiPlayerId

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
    this.sessions.set(aiPlayerId, {
      socket: dummySocket,
      info: aiPlayerInfo,
      userId: `ai-politician-${aiPlayerId}`,
    })

    // ゲーム状態を更新
    if (this.gameState) {
      this.gameState.politicianPlayerId = aiPlayerId
    }

    console.log(`[AI] AI politician added: ${aiPlayerId}`)

    // 役割を再割り当て
    this.assignRoles()

    // 全員に通知
    this.broadcast({
      type: "player_joined",
      player: aiPlayerInfo,
    })

    this.broadcastPlayersUpdate()
  }

  /**
   * AI政治家がランダムにカードを選択
   */
  private async handleAiCardSelection(): Promise<void> {
    if (!this.gameState || !this.aiPoliticianId) {
      console.error(
        "[AI] Cannot select card: game state or AI politician not found",
      )
      return
    }

    // DBからこのルームで使用可能なカードを取得
    const db = drizzle(this.env.policy_detective_db, { schema })
    const roomCardsData = await db
      .select({
        cardId: schema.roomCards.cardId,
      })
      .from(schema.roomCards)
      .where(eq(schema.roomCards.roomId, this.roomId))

    if (roomCardsData.length === 0) {
      console.error("[AI] No cards available for this room")
      return
    }

    // ランダムにカードを選択
    const randomIndex = Math.floor(Math.random() * roomCardsData.length)
    const selectedCardId = roomCardsData[randomIndex].cardId

    console.log(`[AI] AI politician selected card: ${selectedCardId}`)

    // ゲーム状態を更新
    this.gameState.selectedCardId = selectedCardId
    this.gameState.status = "questioning"

    // AI政治家にのみカードIDを通知
    this.sendToPlayer(this.aiPoliticianId, {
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

    // AI探偵がいる場合、最初の質問を自動的に開始
    if (this.aiDetectiveId) {
      console.log(`[AI] AI detective will start asking questions`)
      await this.handleAiDetectiveQuestion()
    }
  }

  /**
   * AI政治家が質問に自動回答
   */
  private async handleAiAnswer(questionId: string): Promise<void> {
    if (!this.gameState || !this.aiPoliticianId) {
      console.error("[AI] Cannot answer: game state or AI politician not found")
      return
    }

    // 質問を検索
    const question = this.gameState.questions.find((q) => q.id === questionId)
    if (!question) {
      console.error(`[AI] Question not found: ${questionId}`)
      return
    }

    if (question.answer) {
      console.log(`[AI] Question already answered: ${questionId}`)
      return
    }

    // 選択されたカード情報を取得
    if (!this.gameState.selectedCardId) {
      console.error("[AI] No card selected")
      return
    }

    const db = drizzle(this.env.policy_detective_db, { schema })
    const cards = await db
      .select()
      .from(schema.cards)
      .where(eq(schema.cards.id, this.gameState.selectedCardId))
      .limit(1)

    if (cards.length === 0) {
      console.error(`[AI] Card not found: ${this.gameState.selectedCardId}`)
      return
    }

    const selectedCard = cards[0]

    // これまでの質問と回答を取得
    const previousQuestions = this.gameState.questions
      .filter((q) => q.answer)
      .map((q) => ({
        questionText: q.questionText,
        answer: q.answer!,
      }))

    try {
      // Gemini APIを呼び出して回答を生成
      const { generateAiPoliticianAnswer } = await import("../lib/gemini")
      const answer = await generateAiPoliticianAnswer({
        apiKey: this.env.GEMINI_API_KEY,
        selectedCard,
        questionText: question.questionText,
        previousQuestions,
      })

      console.log(`[AI] AI politician answered: ${answer}`)

      // 回答を記録
      question.answer = answer
      question.answeredAt = new Date().toISOString()

      // 全員に回答を通知
      this.broadcast({
        type: "answer",
        questionId,
        answer,
      })
    } catch (error) {
      console.error("[AI] Failed to generate answer:", error)
      // エラー時はデフォルトで中立的な回答
      const fallbackAnswer = "probably_no"
      question.answer = fallbackAnswer
      question.answeredAt = new Date().toISOString()

      this.broadcast({
        type: "answer",
        questionId,
        answer: fallbackAnswer,
      })
    }
  }

  /**
   * AI探偵を追加
   */
  private async addAiDetective(): Promise<void> {
    const aiPlayerId = crypto.randomUUID()
    this.aiDetectiveId = aiPlayerId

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
    this.sessions.set(aiPlayerId, {
      socket: dummySocket,
      info: aiPlayerInfo,
      userId: `ai-detective-${aiPlayerId}`,
    })

    // ゲーム状態を更新（assignRolesで再割り当てされるため、ここでは追加しない）

    console.log(`[AI] AI detective added: ${aiPlayerId}`)

    // 役割を再割り当て
    this.assignRoles()

    // 全員に通知
    this.broadcast({
      type: "player_joined",
      player: aiPlayerInfo,
    })

    this.broadcastPlayersUpdate()
  }

  /**
   * AI探偵が質問を生成して送信
   */
  private async handleAiDetectiveQuestion(): Promise<void> {
    if (!this.gameState || !this.aiDetectiveId) {
      console.error(
        "[AI] Cannot ask question: game state or AI detective not found",
      )
      return
    }

    if (this.gameState.questionsCount >= 3) {
      console.log("[AI] Maximum questions reached")
      return
    }

    // DBからこのルームで使用可能なカードを取得
    const db = drizzle(this.env.policy_detective_db, { schema })
    const roomCardsData = await db
      .select({
        cardId: schema.roomCards.cardId,
      })
      .from(schema.roomCards)
      .where(eq(schema.roomCards.roomId, this.roomId))

    if (roomCardsData.length === 0) {
      console.error("[AI] No cards available for this room")
      return
    }

    // カード情報を取得
    const cardIds = roomCardsData.map((rc) => rc.cardId)
    const cards = await db
      .select()
      .from(schema.cards)
      .where(
        cardIds.length === 1
          ? eq(schema.cards.id, cardIds[0])
          : sql`${schema.cards.id} IN ${cardIds}`,
      )

    // これまでの質問と回答を取得
    const previousQuestions = this.gameState.questions
      .filter((q) => q.answer)
      .map((q) => ({
        questionText: q.questionText,
        answer: q.answer!,
      }))

    try {
      // Gemini APIを呼び出して質問を生成
      const { generateAiDetectiveQuestion } = await import("../lib/gemini")
      const questionText = await generateAiDetectiveQuestion({
        apiKey: this.env.GEMINI_API_KEY,
        availableCards: cards,
        previousQuestions,
      })

      console.log(`[AI] AI detective asked: ${questionText}`)

      // 質問を作成
      const question: QuestionInfo = {
        id: crypto.randomUUID(),
        questionNumber: this.gameState.questionsCount + 1,
        questionText,
        askerPlayerId: this.aiDetectiveId,
        askerDisplayName: "AI探偵",
      }

      // ゲーム状態を更新
      this.gameState.questions.push(question)
      this.gameState.questionsCount++

      // 全員に質問を通知
      this.broadcast({
        type: "question",
        question,
      })
    } catch (error) {
      console.error("[AI] Failed to generate question:", error)
    }
  }

  /**
   * AI探偵が推理を実行
   */
  private async handleAiDetectiveGuess(): Promise<void> {
    if (!this.gameState || !this.aiDetectiveId) {
      console.error("[AI] Cannot guess: game state or AI detective not found")
      return
    }

    if (!this.gameState.selectedCardId) {
      console.error("[AI] No card selected")
      return
    }

    // DBからこのルームで使用可能なカードを取得
    const db = drizzle(this.env.policy_detective_db, { schema })
    const roomCardsData = await db
      .select({
        cardId: schema.roomCards.cardId,
      })
      .from(schema.roomCards)
      .where(eq(schema.roomCards.roomId, this.roomId))

    if (roomCardsData.length === 0) {
      console.error("[AI] No cards available for this room")
      return
    }

    // カード情報を取得
    const cardIds = roomCardsData.map((rc) => rc.cardId)
    const cards = await db
      .select()
      .from(schema.cards)
      .where(
        cardIds.length === 1
          ? eq(schema.cards.id, cardIds[0])
          : sql`${schema.cards.id} IN ${cardIds}`,
      )

    // これまでの質問と回答を取得
    const previousQuestions = this.gameState.questions
      .filter((q) => q.answer)
      .map((q) => ({
        questionText: q.questionText,
        answer: q.answer!,
      }))

    try {
      // Gemini APIを呼び出して推理を実行
      const { generateAiDetectiveGuess } = await import("../lib/gemini")
      const guessedCardId = await generateAiDetectiveGuess({
        apiKey: this.env.GEMINI_API_KEY,
        availableCards: cards,
        previousQuestions,
      })

      console.log(`[AI] AI detective guessed card ID: ${guessedCardId}`)

      // 結果を判定
      const isCorrect = guessedCardId === this.gameState.selectedCardId
      this.gameState.result = isCorrect ? "detective_win" : "politician_win"
      this.gameState.guessedCardId = guessedCardId
      this.gameState.status = "finished"

      // 全員に結果を通知
      this.broadcast({
        type: "game_finished",
        result: this.gameState.result,
        selectedCardId: this.gameState.selectedCardId,
        guessedCardId,
      })
    } catch (error) {
      console.error("[AI] Failed to make guess:", error)
      // エラー時はランダムに推理
      const randomCard = cards[Math.floor(Math.random() * cards.length)]
      const isCorrect = randomCard.id === this.gameState.selectedCardId
      this.gameState.result = isCorrect ? "detective_win" : "politician_win"
      this.gameState.guessedCardId = randomCard.id
      this.gameState.status = "finished"

      this.broadcast({
        type: "game_finished",
        result: this.gameState.result,
        selectedCardId: this.gameState.selectedCardId,
        guessedCardId: randomCard.id,
      })
    }
  }
}
