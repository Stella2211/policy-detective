import { useState, useRef, useEffect } from "react"
import { Send } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Badge } from "../ui/badge"
import type { QuestionInfo, GameState } from "../../types/websocket"

export interface QuestionChatProps {
  questions: QuestionInfo[]
  myRole?: "politician" | "detective" | "spectator" | null
  myPlayerId?: string | null
  gameStatus?: GameState["status"]
  questionsCount: number
  maxQuestions?: number
  onAskQuestion?: (questionText: string) => void
  onAnswerQuestion?: (
    questionId: string,
    answer: "yes" | "probably_yes" | "probably_no" | "no",
  ) => void
}

const answerLabels = {
  yes: "はい",
  probably_yes: "多分そう",
  probably_no: "多分違う",
  no: "いいえ",
}

const answerColors = {
  yes: "bg-green-100 text-green-700 border-green-300",
  probably_yes: "bg-blue-100 text-blue-700 border-blue-300",
  probably_no: "bg-orange-100 text-orange-700 border-orange-300",
  no: "bg-red-100 text-red-700 border-red-300",
}

export function QuestionChat({
  questions,
  myRole,
  myPlayerId: _myPlayerId,
  gameStatus,
  questionsCount,
  maxQuestions = 3,
  onAskQuestion,
  onAnswerQuestion,
}: QuestionChatProps) {
  const [questionText, setQuestionText] = useState("")
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // 新しい質問が追加されたら自動で最下部にスクロール
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [questions])

  const handleAskQuestion = (e: React.FormEvent) => {
    e.preventDefault()
    if (questionText.trim() && onAskQuestion && questionsCount < maxQuestions) {
      onAskQuestion(questionText.trim())
      setQuestionText("")
    }
  }

  const handleAnswerClick = (
    questionId: string,
    answer: "yes" | "probably_yes" | "probably_no" | "no",
  ) => {
    if (onAnswerQuestion) {
      onAnswerQuestion(questionId, answer)
    }
  }

  const canAskQuestion =
    myRole === "detective" &&
    gameStatus === "questioning" &&
    questionsCount < maxQuestions
  const canAnswer = myRole === "politician" && gameStatus === "questioning"

  return (
    <Card className="bg-white border-gray-200 shadow-md flex flex-col h-full">
      <CardHeader className="flex-shrink-0">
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
          {questions.length === 0 ? (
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
                    <p className="text-gray-900 break-words">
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
                        多分そう
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-orange-50 border-orange-300 text-orange-700 hover:bg-orange-100"
                        onClick={() => handleAnswerClick(q.id, "probably_no")}
                      >
                        多分違う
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
                      回答待ち...
                    </div>
                  )}
                </div>
              ))}
              {/* 自動スクロール用の要素 */}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {canAskQuestion && (
          <form
            onSubmit={handleAskQuestion}
            className="flex gap-2 flex-shrink-0"
          >
            <Input
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="質問を入力..."
              className="bg-white border-gray-300 text-gray-900 flex-1"
              disabled={questionsCount >= maxQuestions}
            />
            <Button
              type="submit"
              disabled={!questionText.trim() || questionsCount >= maxQuestions}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        )}

        {!canAskQuestion &&
          myRole === "detective" &&
          gameStatus === "questioning" && (
            <div className="text-center text-gray-600 text-sm flex-shrink-0">
              質問の上限に達しました
            </div>
          )}
      </CardContent>
    </Card>
  )
}
