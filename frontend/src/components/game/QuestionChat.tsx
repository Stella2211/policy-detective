import { useState, useRef, useEffect } from "react"
import { Send } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { Badge } from "../ui/badge"
import { ScrollArea } from "../ui/scroll-area"
import type { QuestionInfo } from "../../types/websocket"

export interface QuestionChatProps {
  questions: QuestionInfo[]
  myRole?: "politician" | "detective" | "spectator" | null
  myPlayerId?: string | null
  gameStatus?: "waiting" | "card_selection" | "questioning" | "finished"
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
  yes: "bg-green-500/20 text-green-400 border-green-500/50",
  probably_yes: "bg-blue-500/20 text-blue-400 border-blue-500/50",
  probably_no: "bg-orange-500/20 text-orange-400 border-orange-500/50",
  no: "bg-red-500/20 text-red-400 border-red-500/50",
}

export function QuestionChat({
  questions,
  myRole,
  myPlayerId,
  gameStatus,
  questionsCount,
  maxQuestions = 3,
  onAskQuestion,
  onAnswerQuestion,
}: QuestionChatProps) {
  const [questionText, setQuestionText] = useState("")
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // 新しい質問が追加されたら自動スクロール
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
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
    <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700 flex flex-col h-full">
      <CardHeader className="flex-shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="text-white text-xl">質問・回答</CardTitle>
          <Badge
            variant="outline"
            className={
              questionsCount >= maxQuestions
                ? "bg-red-500/20 text-red-400 border-red-500/50"
                : "bg-cyan-500/20 text-cyan-400 border-cyan-500/50"
            }
          >
            {questionsCount} / {maxQuestions}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col min-h-0">
        <ScrollArea className="flex-1 pr-4 mb-4" ref={scrollAreaRef}>
          {questions.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              まだ質問がありません
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q) => (
                <div key={q.id} className="space-y-2">
                  <div className="bg-slate-900/50 rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-cyan-400 text-sm font-medium">
                        質問 {q.questionNumber}
                      </span>
                      <span className="text-gray-500 text-xs">
                        {q.askerDisplayName}
                      </span>
                    </div>
                    <p className="text-white">{q.questionText}</p>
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
                        className="bg-green-500/10 border-green-500/50 text-green-400 hover:bg-green-500/20"
                        onClick={() => handleAnswerClick(q.id, "yes")}
                      >
                        はい
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-blue-500/10 border-blue-500/50 text-blue-400 hover:bg-blue-500/20"
                        onClick={() => handleAnswerClick(q.id, "probably_yes")}
                      >
                        多分そう
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-orange-500/10 border-orange-500/50 text-orange-400 hover:bg-orange-500/20"
                        onClick={() => handleAnswerClick(q.id, "probably_no")}
                      >
                        多分違う
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-red-500/10 border-red-500/50 text-red-400 hover:bg-red-500/20"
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
            </div>
          )}
        </ScrollArea>

        {canAskQuestion && (
          <form
            onSubmit={handleAskQuestion}
            className="flex gap-2 flex-shrink-0"
          >
            <Input
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="質問を入力..."
              className="bg-slate-900 border-slate-700 text-white flex-1"
              disabled={questionsCount >= maxQuestions}
            />
            <Button
              type="submit"
              disabled={!questionText.trim() || questionsCount >= maxQuestions}
              className="bg-cyan-500 hover:bg-cyan-600"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        )}

        {!canAskQuestion &&
          myRole === "detective" &&
          gameStatus === "questioning" && (
            <div className="text-center text-gray-400 text-sm flex-shrink-0">
              質問の上限に達しました
            </div>
          )}
      </CardContent>
    </Card>
  )
}
