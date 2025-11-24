import type {
  AnswerMessage,
  CardSelectedMessage,
  GuessMessage,
  QuestionInfo,
  QuestionMessage,
} from "../../types/websocket"
import type { GameRoomContext } from "./types"
import {
  broadcast,
  broadcastPlayersUpdate,
  sendError,
  sendToPlayer,
} from "./message-sender"
import { createDb } from "../database"
import { eq } from "drizzle-orm"
import * as schema from "../../db/schema"
import { cancelMatchingTimeout } from "./matching-timeout-manager"

/**
 * マッチング終了を処理（プレイヤーからのリクエスト用）
 */
export async function handleStartMatchingEnd(
  ctx: GameRoomContext,
  playerId: string,
  onAiCardSelection: () => Promise<void>,
): Promise<void> {
  const session = ctx.sessions.get(playerId)

  if (!session || !session.info.isHost) {
    sendError(session?.socket, "Only host can end matching")
    return
  }

  if (!ctx.gameState || ctx.gameState.status !== "matching") {
    sendError(session.socket, "Not in matching phase")
    return
  }

  // 探偵が1人以上参加しているか確認
  if (ctx.gameState.detectivePlayerIds.length === 0) {
    sendError(session.socket, "At least one detective is required")
    return
  }

  await executeMatchingEnd(ctx, playerId, onAiCardSelection)
}

/**
 * マッチング終了を強制実行（切断タイマー発火時のAI追加用）
 * セッションチェックをスキップして、直接マッチング終了処理を行う
 */
export async function forceStartMatchingEnd(
  ctx: GameRoomContext,
  onAiCardSelection: () => Promise<void>,
): Promise<void> {
  if (!ctx.gameState || ctx.gameState.status !== "matching") {
    console.log("[FORCE-MATCHING-END] Not in matching phase, skipping")
    return
  }

  // 探偵が1人以上参加しているか確認（AI探偵も含む）
  if (
    ctx.gameState.detectivePlayerIds.length === 0 &&
    !ctx.aiDetectiveId
  ) {
    console.error("[FORCE-MATCHING-END] No detectives available")
    return
  }

  // 政治家がいるか確認（AI政治家も含む）
  if (!ctx.gameState.politicianPlayerId && !ctx.aiPoliticianId) {
    console.error("[FORCE-MATCHING-END] No politician available")
    return
  }

  await executeMatchingEnd(ctx, undefined, onAiCardSelection)
}

/**
 * マッチング終了の共通処理
 */
async function executeMatchingEnd(
  ctx: GameRoomContext,
  excludePlayerId: string | undefined,
  onAiCardSelection: () => Promise<void>,
): Promise<void> {
  if (!ctx.gameState) return

  // マッチングタイムアウトタイマーをキャンセル
  await cancelMatchingTimeout(ctx)

  // ゲーム状態をカード選択段階に移行
  ctx.gameState.status = "card_selecting"
  await ctx.persistGameState()

  // DBのroomsテーブルを更新（ステータスを保存）
  try {
    const db = createDb(ctx.env.policy_detective_db)
    await db
      .update(schema.rooms)
      .set({
        status: "card_selecting",
      })
      .where(eq(schema.rooms.id, ctx.roomId))
  } catch (error) {
    console.error("Failed to update room status:", error)
  }

  // 全員にマッチング終了を通知
  broadcast(ctx, {
    type: "matching_ended",
  })

  // 政治家以外にカード選択待ちメッセージを送信
  for (const [id] of ctx.sessions) {
    if (id !== excludePlayerId) {
      sendToPlayer(ctx, id, {
        type: "waiting_card_selection",
        message: "政治家がカードを選択中です。お待ちください……",
      })
    }
  }

  // プレイヤーリストを更新
  broadcastPlayersUpdate(ctx)

  // AI対戦モードの場合、AI政治家が自動的にカードを選択
  if (ctx.isAiGame && ctx.aiPoliticianId) {
    await onAiCardSelection()
  }
}

/**
 * カード選択を処理
 */
export async function handleCardSelected(
  ctx: GameRoomContext,
  playerId: string,
  message: CardSelectedMessage,
  onAiDetectiveQuestion: () => Promise<void>,
): Promise<void> {
  const session = ctx.sessions.get(playerId)
  if (!session || session.info.role !== "politician") {
    sendError(session?.socket, "Only politician can select a card")
    return
  }

  if (!ctx.gameState) {
    sendError(session.socket, "Game not started")
    return
  }

  // ゲーム状態を更新
  ctx.gameState.selectedCardId = message.cardId
  ctx.gameState.status = "questioning"
  await ctx.persistGameState()

  // DBのroomsテーブルを更新（ステータスを保存）
  try {
    const db = createDb(ctx.env.policy_detective_db)
    await db
      .update(schema.rooms)
      .set({
        status: "questioning",
      })
      .where(eq(schema.rooms.id, ctx.roomId))
  } catch (error) {
    console.error("Failed to update room status:", error)
  }

  // 政治家にのみカードIDを通知（他のプレイヤーには通知しない）
  sendToPlayer(ctx, playerId, {
    type: "card_selected",
  })

  // 全員にゲーム開始を通知
  broadcast(ctx, {
    type: "game_started",
    gameState: {
      ...ctx.gameState,
      selectedCardId: undefined, // カードIDは隠す
    },
  })

  // AI探偵がいる場合、最初の質問を自動的に開始
  if (ctx.aiDetectiveId) {
    await onAiDetectiveQuestion()
  }
}

/**
 * 質問を処理
 */
export async function handleQuestion(
  ctx: GameRoomContext,
  playerId: string,
  message: QuestionMessage,
  onAiAnswer: (questionId: string) => Promise<void>,
): Promise<void> {
  const session = ctx.sessions.get(playerId)
  if (!session || session.info.role !== "detective") {
    sendError(session?.socket, "Only detectives can ask questions")
    return
  }

  if (!ctx.gameState || ctx.gameState.status !== "questioning") {
    sendError(session.socket, "Cannot ask questions at this time")
    return
  }

  if (ctx.gameState.questionsCount >= 3) {
    sendError(session.socket, "Maximum questions reached")
    return
  }

  // AI検閲: 質問内容をチェック
  try {
    const db = createDb(ctx.env.policy_detective_db)

    // このルームで使用可能なカード一覧を取得
    const roomCardsData = await db
      .select({
        card: schema.cards,
      })
      .from(schema.roomCards)
      .innerJoin(schema.cards, eq(schema.roomCards.cardId, schema.cards.id))
      .where(eq(schema.roomCards.roomId, ctx.roomId))

    const availableCards = roomCardsData.map(
      (rc: { card: typeof schema.cards.$inferSelect }) => rc.card,
    )

    // Gemini APIで検閲
    const { moderateContent } = await import("../gemini")
    const moderationResult = await moderateContent({
      apiKey: ctx.env.GEMINI_API_KEY,
      content: message.questionText,
      availableCards,
      env: ctx.env,
    })

    if (moderationResult.isViolation) {
      // 違反タイプに応じたエラーメッセージを生成
      let errorMessage = "この質問は送信できません。"
      switch (moderationResult.violationType) {
        case "sensitive":
          errorMessage =
            "センシティブな内容が含まれているため、この質問は送信できません。"
          break
        case "spam":
          errorMessage =
            "スパムまたは不適切な内容が含まれているため、この質問は送信できません。"
          break
        case "card_related":
          errorMessage =
            "カードに関する直接的な質問は禁止されています。より一般的な質問をお願いします。"
          break
      }

      sendError(session.socket, errorMessage)
      return
    }
  } catch (error) {
    // AI検閲に失敗した場合はログに記録して通常処理を続行
    const { logError } = await import("../logger")
    logError(
      ctx.env,
      "handleQuestion (AI moderation)",
      new Error(
        `Failed to moderate question: "${message.questionText}". Error: ${error}`,
      ),
    )
    // 検閲失敗時は通常処理を続行（偽陽性を避ける）
  }

  // 質問を作成
  const question: QuestionInfo = {
    id: crypto.randomUUID(),
    questionNumber: ctx.gameState.questionsCount + 1,
    questionText: message.questionText,
    askerPlayerId: playerId,
    askerDisplayName: session.info.displayName,
  }

  // ゲーム状態を更新
  ctx.gameState.questions.push(question)
  ctx.gameState.questionsCount++
  await ctx.persistGameState()

  // 全員に質問を通知
  broadcast(ctx, {
    type: "question",
    question,
  })

  // AI対戦モードの場合、AI政治家が自動回答
  if (ctx.isAiGame && ctx.aiPoliticianId) {
    await onAiAnswer(question.id)
  }
}

/**
 * 回答を処理
 */
export async function handleAnswer(
  ctx: GameRoomContext,
  playerId: string,
  message: AnswerMessage,
  onAiDetectiveAction: () => Promise<void>,
): Promise<void> {
  const session = ctx.sessions.get(playerId)
  if (!session || session.info.role !== "politician") {
    sendError(session?.socket, "Only politician can answer questions")
    return
  }

  if (!ctx.gameState) {
    sendError(session.socket, "Game not started")
    return
  }

  // 質問を検索
  const question = ctx.gameState.questions.find(
    (q) => q.id === message.questionId,
  )
  if (!question) {
    sendError(session.socket, "Question not found")
    return
  }

  if (question.answer) {
    sendError(session.socket, "Question already answered")
    return
  }

  // 回答を記録
  question.answer = message.answer
  question.answeredAt = new Date().toISOString()
  await ctx.persistGameState()

  // 全員に回答を通知
  broadcast(ctx, {
    type: "answer",
    questionId: message.questionId,
    answer: message.answer,
  })

  // AI対戦モードで、AI探偵がいる場合は自動質問または推理
  if (ctx.isAiGame && ctx.aiDetectiveId && ctx.gameState) {
    await onAiDetectiveAction()
  }
}

/**
 * 推理を処理
 */
export async function handleGuess(
  ctx: GameRoomContext,
  playerId: string,
  message: GuessMessage,
): Promise<void> {
  const session = ctx.sessions.get(playerId)
  if (!session || session.info.role !== "detective") {
    sendError(session?.socket, "Only detectives can make a guess")
    return
  }

  if (!ctx.gameState || ctx.gameState.status !== "questioning") {
    sendError(session.socket, "Cannot guess at this time")
    return
  }

  if (!ctx.gameState.selectedCardId) {
    sendError(session.socket, "No card selected")
    return
  }

  // 結果を判定
  const isCorrect = message.cardId === ctx.gameState.selectedCardId
  ctx.gameState.result = isCorrect ? "detective_win" : "politician_win"
  ctx.gameState.guessedCardId = message.cardId
  ctx.gameState.status = "finished"
  await ctx.persistGameState()

  // DBのroomsテーブルを更新（結果を保存）
  try {
    const db = createDb(ctx.env.policy_detective_db)
    await db
      .update(schema.rooms)
      .set({
        status: "finished",
        result: ctx.gameState.result,
        closedAt: new Date(),
      })
      .where(eq(schema.rooms.id, ctx.roomId))
  } catch (error) {
    console.error("Failed to update room result:", error)
  }

  // 全員に結果を通知
  broadcast(ctx, {
    type: "game_finished",
    result: ctx.gameState.result,
    selectedCardId: ctx.gameState.selectedCardId,
    guessedCardId: message.cardId,
  })
}
