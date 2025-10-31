import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog"
import { Button } from "../ui/button"
import { Badge } from "../ui/badge"
import type { QuestionInfo } from "../../types/websocket"

export interface QuestionDialogProps {
  question: QuestionInfo | null
  onAnswer: (
    questionId: string,
    answer: "yes" | "probably_yes" | "probably_no" | "no",
  ) => void
  onClose: () => void
}

const answerOptions = [
  { value: "yes" as const, label: "はい", color: "bg-green-500 hover:bg-green-600" },
  { value: "probably_yes" as const, label: "多分そう", color: "bg-blue-500 hover:bg-blue-600" },
  { value: "probably_no" as const, label: "多分違う", color: "bg-orange-500 hover:bg-orange-600" },
  { value: "no" as const, label: "いいえ", color: "bg-red-500 hover:bg-red-600" },
]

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

  const handleAnswer = (answer: "yes" | "probably_yes" | "probably_no" | "no") => {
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
      <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4 mb-2">
            <DialogTitle className="text-white text-2xl">
              新しい質問が届きました
            </DialogTitle>
            <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/50">
              質問 {question.questionNumber}
            </Badge>
          </div>
          <DialogDescription className="text-gray-400">
            {question.askerDisplayName}さんからの質問
          </DialogDescription>
        </DialogHeader>

        <div className="my-6">
          <div className="bg-slate-900/50 rounded-lg p-6 border border-slate-700">
            <p className="text-white text-lg leading-relaxed">
              {question.questionText}
            </p>
          </div>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-3">
          {answerOptions.map((option) => (
            <Button
              key={option.value}
              onClick={() => handleAnswer(option.value)}
              className={`${option.color} text-white flex-1`}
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
