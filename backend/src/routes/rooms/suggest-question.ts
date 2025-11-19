import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { generateAiDetectiveQuestion } from "../../lib/gemini"
import { logError } from "../../lib/logger"
import { suggestQuestionSchema } from "../../schemas/ai"
import * as schema from "../../db/schema"

/**
 * POST /rooms/:roomId/suggest-question - AI質問候補を生成
 *
 * 探偵役プレイヤーが質問を考える際に、AIが質問候補を生成する。
 * これまでの質問履歴と場に出ているカードを考慮して最適な質問を提案する。
 */
export const suggestQuestion = factory.createHandlers(
  zValidator("param", suggestQuestionSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { roomId } = c.req.valid("param")

    try {
      // ルーム情報を取得
      const room = await db
        .select()
        .from(schema.rooms)
        .where(eq(schema.rooms.id, roomId))
        .limit(1)

      if (room.length === 0) {
        throw new HTTPException(404, { message: "ルームが見つかりません" })
      }

      // questioning状態でない場合はエラー
      if (room[0].status !== "questioning") {
        throw new HTTPException(400, {
          message: "質問フェーズではありません",
        })
      }

      // この部屋で使用するカードを取得
      const roomCardsData = await db
        .select({
          id: schema.cards.id,
          title: schema.cards.title,
          description: schema.cards.description,
          imageKey: schema.cards.imageKey,
          imageUrl: schema.cards.imageUrl,
          isActive: schema.cards.isActive,
          createdAt: schema.cards.createdAt,
          updatedAt: schema.cards.updatedAt,
        })
        .from(schema.roomCards)
        .where(eq(schema.roomCards.roomId, roomId))
        .innerJoin(schema.cards, eq(schema.roomCards.cardId, schema.cards.id))

      if (roomCardsData.length === 0) {
        throw new HTTPException(404, {
          message: "ルームにカードが設定されていません",
        })
      }

      // Durable Objectから質問履歴を取得
      const gameRoomId = c.env.GAME_ROOM.idFromName(roomId)
      const gameRoomStub = c.env.GAME_ROOM.get(gameRoomId)

      // Durable Objectに質問履歴をリクエスト
      const response = await gameRoomStub.fetch(
        new Request("http://internal/questions", {
          method: "GET",
        }),
      )

      if (!response.ok) {
        throw new HTTPException(500, {
          message: "質問履歴の取得に失敗しました",
        })
      }

      const questionsData = (await response.json()) as Array<{
        questionText: string
        answer?: "yes" | "probably_yes" | "probably_no" | "no"
      }>

      // 回答済みの質問のみをフィルタリング
      const answeredQuestions = questionsData.filter((q) => q.answer)

      // Gemini APIキーを確認
      if (!c.env.GEMINI_API_KEY) {
        throw new HTTPException(500, {
          message: "Gemini APIキーが設定されていません",
        })
      }

      // AIで質問候補を生成
      const suggestedQuestion = await generateAiDetectiveQuestion({
        apiKey: c.env.GEMINI_API_KEY,
        availableCards: roomCardsData,
        previousQuestions: answeredQuestions.map((q) => ({
          questionText: q.questionText,
          answer: q.answer ?? "no",
        })),
      })

      return c.json({
        suggestedQuestion,
      })
    } catch (error) {
      logError(c.env, "POST /rooms/:roomId/suggest-question", error)

      // HTTPExceptionの場合はそのまま再スロー
      if (error instanceof HTTPException) {
        throw error
      }

      // その他のエラーは500エラーとして扱う
      throw new HTTPException(500, {
        message: "質問候補の生成に失敗しました",
      })
    }
  },
)
