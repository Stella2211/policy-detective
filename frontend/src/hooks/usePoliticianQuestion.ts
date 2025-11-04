import { useState, useRef, useEffect } from "react"
import type { GameState, PlayerRole, QuestionInfo } from "../types/websocket"

export interface UsePoliticianQuestionReturn {
  currentQuestion: QuestionInfo | null
}

/**
 * 政治家の場合、新しい未回答の質問が来たら表示する
 */
export function usePoliticianQuestion(
  myRole: PlayerRole | null,
  gameState: GameState | null,
): UsePoliticianQuestionReturn {
  const [currentQuestion, setCurrentQuestion] = useState<QuestionInfo | null>(
    null,
  )
  const shownQuestionIds = useRef<Set<string>>(new Set())

  // 政治家の場合、新しい未回答の質問が来たらダイアログに表示
  useEffect(() => {
    if (myRole === "politician" && gameState?.questions) {
      // まだ表示していない未回答の質問を探す
      const newUnansweredQuestion = gameState.questions.find(
        (q) => !q.answer && !shownQuestionIds.current.has(q.id),
      )

      if (newUnansweredQuestion) {
        setCurrentQuestion(newUnansweredQuestion)
        shownQuestionIds.current.add(newUnansweredQuestion.id)
      }
    }
  }, [myRole, gameState?.questions])

  // 現在表示中の質問に回答があった場合、ダイアログを閉じる
  useEffect(() => {
    if (currentQuestion?.answer) {
      setCurrentQuestion(null)
    }
  }, [currentQuestion?.answer])

  return {
    currentQuestion,
  }
}
