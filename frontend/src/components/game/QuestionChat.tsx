import { Send, Sparkles } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { GameState, QuestionInfo } from "../../types/websocket"
import { useSuggestQuestion } from "../../hooks/useSuggestQuestion"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Textarea } from "../ui/textarea"

export interface QuestionChatProps {
  roomId: string
  questions: QuestionInfo[]
  myRole?: "politician" | "detective" | null
  myPlayerId?: string | null
  gameStatus?: GameState["status"]
  questionsCount: number
  maxQuestions?: number
  isAiGame?: boolean
  onAskQuestion?: (questionText: string) => void
  onAnswerQuestion?: (
    questionId: string,
    answer: "yes" | "probably_yes" | "probably_no" | "no",
  ) => void
}

const answerLabels = {
  yes: "はい",
  probably_yes: "部分的にそう",
  probably_no: "部分的に違う",
  no: "いいえ",
}

const answerColors = {
  yes: "bg-green-100 text-green-700 border-green-300",
  probably_yes: "bg-blue-100 text-blue-700 border-blue-300",
  probably_no: "bg-orange-100 text-orange-700 border-orange-300",
  no: "bg-red-100 text-red-700 border-red-300",
}

// テキストエリア自動リサイズの定数
const LINE_HEIGHT = 24 // 1行の高さ (px)
const VERTICAL_PADDING = 16 // 上下のpadding合計 (py-2 = 8px × 2)
const MIN_ROWS = 1
const MAX_ROWS = 4

export function QuestionChat({
  roomId,
  questions,
  myRole,
  myPlayerId: _myPlayerId,
  gameStatus,
  questionsCount,
  maxQuestions = 3,
  isAiGame = false,
  onAskQuestion,
  onAnswerQuestion,
}: QuestionChatProps) {
  const [questionText, setQuestionText] = useState("")
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // AI質問候補生成
  const { mutate: suggestQuestion, isPending: isSuggesting } =
    useSuggestQuestion(roomId)

  // 回答待ち質問の経過時間を追跡
  const [questionStartTimes, setQuestionStartTimes] = useState<
    Record<string, number>
  >({})
  const [aiThinkingStartTime, setAiThinkingStartTime] = useState<number | null>(
    null,
  )
  const [, setTick] = useState(0)

  // 新しい質問が追加されたら自動で最下部にスクロール
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [questions])

  // 回答待ちの質問の開始時刻を記録
  useEffect(() => {
    if (!isAiGame) return

    setQuestionStartTimes((prev) => {
      const newTimes = { ...prev }
      let hasChanges = false

      // 新しい回答待ち質問に開始時刻を記録
      for (const question of questions) {
        if (!question.answer && !newTimes[question.id]) {
          newTimes[question.id] = Date.now()
          hasChanges = true
        }
      }

      // 回答済み質問の時刻を削除
      for (const questionId of Object.keys(newTimes)) {
        const question = questions.find((q) => q.id === questionId)
        if (!question || question.answer) {
          delete newTimes[questionId]
          hasChanges = true
        }
      }

      return hasChanges ? newTimes : prev
    })
  }, [questions, isAiGame])

  // AI探偵が質問・推理を考えている状態を検知
  // ユーザーが政治家役の場合のみAI探偵の思考状態を追跡
  useEffect(() => {
    if (!isAiGame || gameStatus !== "questioning" || myRole !== "politician") {
      setAiThinkingStartTime(null)
      return
    }

    // 全ての質問が回答済みかチェック
    const allQuestionsAnswered = questions.every((q) => q.answer)

    // AI探偵が次の行動を考えている状態
    const isAiThinking =
      allQuestionsAnswered &&
      (questionsCount < maxQuestions || // まだ質問できる場合
        (questionsCount >= maxQuestions && gameStatus === "questioning")) // 推理中の場合

    if (isAiThinking && !aiThinkingStartTime) {
      // AI探偵が考え始めた時刻を記録
      setAiThinkingStartTime(Date.now())
    } else if (!isAiThinking) {
      setAiThinkingStartTime(null)
    }
  }, [
    isAiGame,
    questions,
    questionsCount,
    maxQuestions,
    gameStatus,
    aiThinkingStartTime,
    myRole,
  ])

  // 1秒ごとに経過時間を更新
  useEffect(() => {
    if (
      !isAiGame ||
      (Object.keys(questionStartTimes).length === 0 && !aiThinkingStartTime)
    )
      return

    const interval = setInterval(() => {
      setTick((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [isAiGame, questionStartTimes, aiThinkingStartTime])

  // テキストエリアの自動リサイズ (1行〜4行)
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    // 高さをリセットして正確な scrollHeight を取得
    textarea.style.height = "auto"
    const minHeight = LINE_HEIGHT * MIN_ROWS + VERTICAL_PADDING
    const maxHeight = LINE_HEIGHT * MAX_ROWS + VERTICAL_PADDING

    const scrollHeight = textarea.scrollHeight
    const newHeight = Math.min(Math.max(scrollHeight, minHeight), maxHeight)

    textarea.style.height = `${newHeight}px`
  }, [questionText])

  const handleAskQuestion = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (questionText.trim() && onAskQuestion && questionsCount < maxQuestions) {
      onAskQuestion(questionText.trim())
      setQuestionText("")
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Shift+Enter で送信
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault()
      handleAskQuestion()
    }
    // Enter のみは改行（デフォルト動作）
  }

  const handleAnswerClick = (
    questionId: string,
    answer: "yes" | "probably_yes" | "probably_no" | "no",
  ) => {
    if (onAnswerQuestion) {
      onAnswerQuestion(questionId, answer)
    }
  }

  const handleSuggestQuestion = () => {
    suggestQuestion(undefined, {
      onSuccess: (suggestedQuestion) => {
        setQuestionText(suggestedQuestion)
      },
      onError: (error) => {
        console.error("質問候補の生成に失敗しました:", error)
      },
    })
  }

  const canAskQuestion =
    myRole === "detective" &&
    gameStatus === "questioning" &&
    questionsCount < maxQuestions
  const canAnswer = myRole === "politician" && gameStatus === "questioning"

  return (
    <Card className="bg-white border-gray-200 shadow-md flex flex-col h-full">
      <CardHeader className="shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="text-gray-900 text-xl">質問・回答</CardTitle>
          <Badge
            variant="outline"
            className={
              questionsCount >= maxQuestions
                ? "bg-red-100 text-red-700 border-red-300"
                : "bg-blue-100 text-blue-700 border-blue-300"
            }
          >
            {questionsCount} / {maxQuestions}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col min-h-0">
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto pr-4 mb-4"
        >
          {questions.length === 0 && !isAiGame ? (
            <div className="text-center py-8 text-gray-600">
              まだ質問がありません
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q) => (
                <div key={q.id} className="space-y-2">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-blue-600 text-sm font-medium">
                        質問 {q.questionNumber}
                      </span>
                      <span className="text-gray-500 text-xs">
                        {q.askerDisplayName}
                      </span>
                    </div>
                    <p className="text-gray-900 break-words whitespace-pre-wrap">
                      {q.questionText}
                    </p>
                  </div>

                  {q.answer ? (
                    <div className="pl-4">
                      <Badge className={answerColors[q.answer]}>
                        {answerLabels[q.answer]}
                      </Badge>
                    </div>
                  ) : canAnswer ? (
                    <div className="pl-4 flex gap-2 flex-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-green-50 border-green-300 text-green-700 hover:bg-green-100"
                        onClick={() => handleAnswerClick(q.id, "yes")}
                      >
                        はい
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-blue-50 border-blue-300 text-blue-700 hover:bg-blue-100"
                        onClick={() => handleAnswerClick(q.id, "probably_yes")}
                      >
                        部分的にそう
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-orange-50 border-orange-300 text-orange-700 hover:bg-orange-100"
                        onClick={() => handleAnswerClick(q.id, "probably_no")}
                      >
                        部分的に違う
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-red-50 border-red-300 text-red-700 hover:bg-red-100"
                        onClick={() => handleAnswerClick(q.id, "no")}
                      >
                        いいえ
                      </Button>
                    </div>
                  ) : (
                    <div className="pl-4 text-gray-500 text-sm">
                      {isAiGame && questionStartTimes[q.id] ? (
                        <>
                          AIが解答を準備中…（
                          {Math.floor(
                            (Date.now() - questionStartTimes[q.id]) / 1000,
                          )}
                          秒経過）
                        </>
                      ) : (
                        "回答待ち..."
                      )}
                    </div>
                  )}
                </div>
              ))}

              {/* AI探偵が考え中の表示（ユーザーが政治家役の場合のみ） */}
              {isAiGame && aiThinkingStartTime && myRole === "politician" && (
                <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                  <div className="text-blue-700 text-sm">
                    {questionsCount >= maxQuestions ? (
                      <>
                        AIが推理中…（
                        {Math.floor((Date.now() - aiThinkingStartTime) / 1000)}
                        秒経過）
                      </>
                    ) : (
                      <>
                        AIが質問を考え中…（
                        {Math.floor((Date.now() - aiThinkingStartTime) / 1000)}
                        秒経過）
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* 自動スクロール用の要素 */}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {canAskQuestion && (
          <form onSubmit={handleAskQuestion} className="flex gap-2 shrink-0">
            <Textarea
              ref={textareaRef}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="質問を入力... (Shift+Enterで送信)"
              className="bg-white border-gray-300 text-gray-900 flex-1 resize-none overflow-y-auto"
              disabled={questionsCount >= maxQuestions || isSuggesting}
              rows={1}
              aria-label="質問入力"
              aria-describedby="question-input-help"
            />
            <span id="question-input-help" className="sr-only">
              Enterキーで改行、Shift+Enterで送信できます
            </span>
            <Button
              type="button"
              onClick={handleSuggestQuestion}
              disabled={questionsCount >= maxQuestions || isSuggesting}
              className="bg-purple-600 hover:bg-purple-700"
              title="AIに質問候補を生成してもらう"
              aria-label="AI質問候補を生成"
            >
              <Sparkles className="w-4 h-4" />
            </Button>
            <Button
              type="submit"
              disabled={
                !questionText.trim() ||
                questionsCount >= maxQuestions ||
                isSuggesting
              }
              className="bg-blue-600 hover:bg-blue-700"
              aria-label="質問を送信"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        )}

        {!canAskQuestion &&
          myRole === "detective" &&
          gameStatus === "questioning" && (
            <div className="text-center text-gray-600 text-sm shrink-0">
              質問の上限に達しました
            </div>
          )}
      </CardContent>
    </Card>
  )
}
