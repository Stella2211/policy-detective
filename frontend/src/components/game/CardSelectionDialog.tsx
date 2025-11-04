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

export interface CardSelectionDialogProps {
  open: boolean
  selectedCardId: number | null
  cards: CardData[]
  onConfirm: () => void
  onCancel: () => void
}

export function CardSelectionDialog({
  open,
  selectedCardId,
  cards,
  onConfirm,
  onCancel,
}: CardSelectionDialogProps) {
  const selectedCard = selectedCardId !== null
    ? cards.find((c) => c.id === selectedCardId)
    : null

  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="bg-white border-gray-200">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-gray-900">
            カードを選択しますか？
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-600">
            {selectedCard && (
              <>
                <span className="font-semibold text-gray-900">
                  {selectedCard.title}
                </span>
                を選択します。選択後は変更できません。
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
            className="bg-purple-600 hover:bg-purple-700"
          >
            選択する
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
