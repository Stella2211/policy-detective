import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../../db/schema"
import type { GameRoomContext } from "../types"
import { broadcast, sendToPlayer } from "../message-sender"

/**
 * AI政治家がランダムにカードを選択
 */
export async function handleAiCardSelection(
  ctx: GameRoomContext,
  onAiDetectiveQuestion?: () => Promise<void>,
): Promise<void> {
  if (!ctx.gameState || !ctx.aiPoliticianId) {
    console.error(
      "[AI] Cannot select card: game state or AI politician not found",
    )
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

  // ランダムにカードを選択
  const randomIndex = Math.floor(Math.random() * roomCardsData.length)
  const selectedCardId = roomCardsData[randomIndex].cardId


  // ゲーム状態を更新
  ctx.gameState.selectedCardId = selectedCardId
  ctx.gameState.status = "questioning"

  // AI政治家にのみカードIDを通知
  sendToPlayer(ctx, ctx.aiPoliticianId, {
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
  if (ctx.aiDetectiveId && onAiDetectiveQuestion) {
    await onAiDetectiveQuestion()
  }
}

/**
 * AI政治家が質問に自動回答
 */
export async function handleAiAnswer(
  ctx: GameRoomContext,
  questionId: string,
): Promise<void> {
  if (!ctx.gameState || !ctx.aiPoliticianId) {
    console.error("[AI] Cannot answer: game state or AI politician not found")
    return
  }

  // 質問を検索
  const question = ctx.gameState.questions.find((q) => q.id === questionId)
  if (!question) {
    console.error(`[AI] Question not found: ${questionId}`)
    return
  }

  if (question.answer) {
    return
  }

  // 選択されたカード情報を取得
  if (!ctx.gameState.selectedCardId) {
    console.error("[AI] No card selected")
    return
  }

  const db = drizzle(ctx.env.policy_detective_db, { schema })
  const cards = await db
    .select()
    .from(schema.cards)
    .where(eq(schema.cards.id, ctx.gameState.selectedCardId))
    .limit(1)

  if (cards.length === 0) {
    console.error(`[AI] Card not found: ${ctx.gameState.selectedCardId}`)
    return
  }

  const selectedCard = cards[0]

  // これまでの質問と回答を取得
  const previousQuestions = ctx.gameState.questions
    .filter((q) => q.answer)
    .map((q) => ({
      questionText: q.questionText,
      answer: q.answer!,
    }))

  try {
    // Gemini APIを呼び出して回答を生成
    const { generateAiPoliticianAnswer } = await import("../../gemini")
    const answer = await generateAiPoliticianAnswer({
      apiKey: ctx.env.GEMINI_API_KEY,
      selectedCard,
      questionText: question.questionText,
      previousQuestions,
    })


    // 回答を記録
    question.answer = answer
    question.answeredAt = new Date().toISOString()

    // 全員に回答を通知
    broadcast(ctx, {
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

    broadcast(ctx, {
      type: "answer",
      questionId,
      answer: fallbackAnswer,
    })
  }
}
