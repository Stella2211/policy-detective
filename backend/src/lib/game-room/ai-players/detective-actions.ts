import { eq, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../../db/schema"
import type { QuestionInfo } from "../../../types/websocket"
import type { GameRoomContext } from "../types"
import { broadcast } from "../message-sender"
import { createDb } from "../../database"

/**
 * AI探偵が質問を生成して送信
 */
export async function handleAiDetectiveQuestion(
  ctx: GameRoomContext,
): Promise<void> {
  if (!ctx.gameState || !ctx.aiDetectiveId) {
    console.error(
      "[AI] Cannot ask question: game state or AI detective not found",
    )
    return
  }

  if (ctx.gameState.questionsCount >= 3) {
    return
  }

  // DBからこのルームで使用可能なカードを取得
  const db = drizzle(ctx.env.policy_detective_db, { schema })
  const roomCardsData = await db
    .select({
      cardId: schema.roomCards.cardId,
    })
    .from(schema.roomCards)
    .where(eq(schema.roomCards.roomId, ctx.roomId))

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
  const previousQuestions = ctx.gameState.questions
    .filter((q) => q.answer)
    .map((q) => ({
      questionText: q.questionText,
      answer: q.answer!,
    }))

  try {
    // Gemini APIを呼び出して質問を生成
    const { generateAiDetectiveQuestion } = await import("../../gemini")
    const questionText = await generateAiDetectiveQuestion({
      apiKey: ctx.env.GEMINI_API_KEY,
      availableCards: cards,
      previousQuestions,
    })

    // 質問を作成
    const question: QuestionInfo = {
      id: crypto.randomUUID(),
      questionNumber: ctx.gameState.questionsCount + 1,
      questionText,
      askerPlayerId: ctx.aiDetectiveId,
      askerDisplayName: "AI探偵",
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
  } catch (error) {
    console.error("[AI] Failed to generate question:", error)
  }
}

/**
 * AI探偵が推理を実行
 */
export async function handleAiDetectiveGuess(
  ctx: GameRoomContext,
): Promise<void> {
  if (!ctx.gameState || !ctx.aiDetectiveId) {
    console.error("[AI] Cannot guess: game state or AI detective not found")
    return
  }

  if (!ctx.gameState.selectedCardId) {
    console.error("[AI] No card selected")
    return
  }

  // DBからこのルームで使用可能なカードを取得
  const db = drizzle(ctx.env.policy_detective_db, { schema })
  const roomCardsData = await db
    .select({
      cardId: schema.roomCards.cardId,
    })
    .from(schema.roomCards)
    .where(eq(schema.roomCards.roomId, ctx.roomId))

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
  const previousQuestions = ctx.gameState.questions
    .filter((q) => q.answer)
    .map((q) => ({
      questionText: q.questionText,
      answer: q.answer!,
    }))

  try {
    // Gemini APIを呼び出して推理を実行
    const { generateAiDetectiveGuess } = await import("../../gemini")
    const guessedCardId = await generateAiDetectiveGuess({
      apiKey: ctx.env.GEMINI_API_KEY,
      availableCards: cards,
      previousQuestions,
    })

    // 結果を判定
    const isCorrect = guessedCardId === ctx.gameState.selectedCardId
    ctx.gameState.result = isCorrect ? "detective_win" : "politician_win"
    ctx.gameState.guessedCardId = guessedCardId
    ctx.gameState.status = "finished"
    await ctx.persistGameState()

    // DBのroomsテーブルを更新（結果を保存）
    try {
      const roomDb = createDb(ctx.env.policy_detective_db)
      await roomDb
        .update(schema.rooms)
        .set({
          status: "finished",
          result: ctx.gameState.result,
          closedAt: new Date(),
        })
        .where(eq(schema.rooms.id, ctx.roomId))
    } catch (dbError) {
      console.error("[AI] Failed to update room result:", dbError)
    }

    // 全員に結果を通知
    broadcast(ctx, {
      type: "game_finished",
      result: ctx.gameState.result,
      selectedCardId: ctx.gameState.selectedCardId,
      guessedCardId,
    })
  } catch (error) {
    console.error("[AI] Failed to make guess:", error)
    // エラー時はランダムに推理
    const randomCard = cards[Math.floor(Math.random() * cards.length)]
    const isCorrect = randomCard.id === ctx.gameState.selectedCardId
    ctx.gameState.result = isCorrect ? "detective_win" : "politician_win"
    ctx.gameState.guessedCardId = randomCard.id
    ctx.gameState.status = "finished"
    await ctx.persistGameState()

    // DBのroomsテーブルを更新（結果を保存）
    try {
      const roomDb = createDb(ctx.env.policy_detective_db)
      await roomDb
        .update(schema.rooms)
        .set({
          status: "finished",
          result: ctx.gameState.result,
          closedAt: new Date(),
        })
        .where(eq(schema.rooms.id, ctx.roomId))
    } catch (dbError) {
      console.error("[AI] Failed to update room result:", dbError)
    }

    broadcast(ctx, {
      type: "game_finished",
      result: ctx.gameState.result,
      selectedCardId: ctx.gameState.selectedCardId,
      guessedCardId: randomCard.id,
    })
  }
}
