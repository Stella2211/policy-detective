import { Check, Loader2 } from "lucide-react"
import { useState } from "react"
import { Button } from "../ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card"
import { CardGrid } from "./CardGrid"

export interface CardInfo {
  id: number
  title: string
  description: string
  imageUrl: string | null
}

interface CardSelectionScreenProps {
  cards: CardInfo[]
  isPolitician: boolean
  onSelectCard: (cardId: number) => void
  frameImageUrl?: string | null
}

export function CardSelectionScreen({
  cards,
  isPolitician,
  onSelectCard,
  frameImageUrl,
}: CardSelectionScreenProps) {
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)

  const handleConfirm = () => {
    if (selectedCardId !== null) {
      setIsConfirming(true)
      onSelectCard(selectedCardId)
    }
  }

  const handleCardClick = (cardId: number) => {
    setSelectedCardId(cardId)
  }

  // 政治家以外は待機画面を表示
  if (!isPolitician) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin text-blue-600" />
            <h3 className="text-xl font-semibold mb-2">カード選択中</h3>
            <p className="text-gray-600">
              政治家がカードを選択しています。しばらくお待ちください...
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 政治家はカード選択画面を表示
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>カードを選択してください</CardTitle>
          <CardDescription>
            11枚のカードから1枚を選択してください。探偵役はこのカードを推理します。
          </CardDescription>
        </CardHeader>
      </Card>

      <CardGrid
        cards={cards}
        selectedCardId={selectedCardId ?? undefined}
        onCardClick={handleCardClick}
        isClickable={true}
        myRole="politician"
        gameStatus="card_selecting"
        frameImageUrl={frameImageUrl}
        columns={{ base: 4, sm: 3, lg: 4, twoXl: 4 }}
      />

      {selectedCardId !== null && (
        <Card className="sticky bottom-4 border-blue-600 bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">
                  選択中: {cards.find((c) => c.id === selectedCardId)?.title}
                </p>
                <p className="text-sm text-gray-600">
                  このカードで確定しますか？
                </p>
              </div>
              <Button
                onClick={handleConfirm}
                disabled={isConfirming}
                size="lg"
                className="gap-2"
              >
                {isConfirming ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    送信中...
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    このカードに決定
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
