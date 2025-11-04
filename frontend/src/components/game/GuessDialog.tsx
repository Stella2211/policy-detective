import { Button } from "../ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog"
import type { CardData } from "./CardGrid"

export interface GuessDialogProps {
  open: boolean
  selectedCardId: number | null
  cards: CardData[]
  questionsCount: number
  onConfirm: () => void
  onCancel: () => void
}

export function GuessDialog({
  open,
  selectedCardId,
  cards,
  questionsCount,
  onConfirm,
  onCancel,
}: GuessDialogProps) {
  const selectedCard = selectedCardId !== null
    ? cards.find((c) => c.id === selectedCardId)
    : null

  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="bg-white border-gray-200">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-gray-900">
            このカードで推理しますか？
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-600">
            {selectedCard && (
              <>
                <span className="font-semibold text-gray-900">
                  {selectedCard.title}
                </span>
                を選択して推理を実行します。この選択でゲームが終了します。
                <br />
                <span className="text-blue-600 mt-2 inline-block">
                  現在の質問数: {questionsCount} / 3
                </span>
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button
            variant="outline"
            onClick={onCancel}
            className="border-gray-300 text-gray-700 hover:bg-gray-100"
          >
            キャンセル
          </Button>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-blue-600 hover:bg-blue-700"
          >
            推理する
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
