import { useEffect, useState } from "react"
import type { AnswerType, QuestionInfo } from "../../types/websocket"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog"

export interface QuestionDialogProps {
  question: QuestionInfo | null
  onAnswer: (questionId: string, answer: AnswerType) => void
  onClose: () => void
}

const answerOptions = [
  {
    value: "yes" as const,
    label: "はい",
    color: "bg-green-600 hover:bg-green-700",
  },
  {
    value: "probably_yes" as const,
    label: "部分的にそう",
    color: "bg-blue-600 hover:bg-blue-700",
  },
  {
    value: "probably_no" as const,
    label: "部分的に違う",
    color: "bg-orange-600 hover:bg-orange-700",
  },
  {
    value: "no" as const,
    label: "いいえ",
    color: "bg-red-600 hover:bg-red-700",
  },
] as const

export function QuestionDialog({
  question,
  onAnswer,
  onClose,
}: QuestionDialogProps) {
  const [open, setOpen] = useState(false)

  // 新しい質問が来たらダイアログを開く
  useEffect(() => {
    if (question && !question.answer) {
      setOpen(true)
    } else {
      setOpen(false)
    }
  }, [question])

  const handleAnswer = (answer: AnswerType) => {
    if (question) {
      onAnswer(question.id, answer)
      setOpen(false)
      onClose()
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen)
    if (!newOpen) {
      onClose()
    }
  }

  if (!question) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="bg-white border-gray-200 max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4 mb-2">
            <DialogTitle className="text-gray-900 text-2xl">
              新しい質問が届きました
            </DialogTitle>
            <Badge className="bg-blue-100 text-blue-700 border-blue-300">
              質問 {question.questionNumber}
            </Badge>
          </div>
          <DialogDescription className="text-gray-600">
            {question.askerDisplayName}さんからの質問
          </DialogDescription>
        </DialogHeader>

        <div className="my-6">
          <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
            <p
              className="text-gray-900 text-lg leading-relaxed"
              role="alert"
              aria-live="polite"
            >
              {question.questionText}
            </p>
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 sm:flex sm:flex-row gap-3">
          {answerOptions.map((option) => (
            <Button
              key={option.value}
              onClick={() => handleAnswer(option.value)}
              className={`${option.color} text-white sm:flex-1 h-14 sm:h-auto lg:h-8`}
              size="lg"
            >
              {option.label}
            </Button>
          ))}
        </DialogFooter>

        <p className="text-center text-gray-500 text-sm mt-2">
          ダイアログを閉じても、下の回答ボタンから回答できます
        </p>
      </DialogContent>
    </Dialog>
  )
}
