import { cn } from "../../lib/utils"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card"
import { Badge } from "../ui/badge"

export interface CardData {
  id: number
  title: string
  description: string
  imageUrl?: string | null
}

export interface CardGridProps {
  cards: CardData[]
  selectedCardId?: number
  guessedCardId?: number
  onCardClick?: (cardId: number) => void
  isClickable?: boolean
  myRole?: "politician" | "detective" | "spectator" | null
  gameStatus?: "waiting" | "card_selection" | "questioning" | "finished"
}

export function CardGrid({
  cards,
  selectedCardId,
  guessedCardId,
  onCardClick,
  isClickable = false,
  myRole,
  gameStatus,
}: CardGridProps) {
  const handleCardClick = (cardId: number) => {
    if (isClickable && onCardClick) {
      onCardClick(cardId)
    }
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const isSelected = selectedCardId === card.id
        const isGuessed = guessedCardId === card.id
        const showClickable =
          isClickable &&
          ((myRole === "politician" && gameStatus === "card_selection") ||
            (myRole === "detective" && gameStatus === "questioning"))

        return (
          <Card
            key={card.id}
            className={cn(
              "transition-all duration-200 border-slate-700 relative",
              showClickable &&
                "cursor-pointer hover:border-cyan-500 hover:shadow-lg hover:shadow-cyan-500/20 hover:scale-105 active:scale-95",
              isSelected &&
                gameStatus === "finished" &&
                "border-green-500 bg-green-500/10 shadow-lg shadow-green-500/20",
              isGuessed &&
                gameStatus === "finished" &&
                !isSelected &&
                "border-red-500 bg-red-500/10 shadow-lg shadow-red-500/20",
              !showClickable && "bg-slate-800/50",
            )}
            onClick={() => handleCardClick(card.id)}
          >
            {card.imageUrl && (
              <div className="aspect-video w-full overflow-hidden rounded-t-lg bg-slate-900">
                <img
                  src={card.imageUrl}
                  alt={card.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-white text-base leading-tight">
                  {card.title}
                </CardTitle>
                {gameStatus === "finished" && isSelected && (
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/50 shrink-0">
                    正解
                  </Badge>
                )}
                {gameStatus === "finished" && isGuessed && !isSelected && (
                  <Badge className="bg-red-500/20 text-red-400 border-red-500/50 shrink-0">
                    推理
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-400 text-sm line-clamp-2">
                {card.description}
              </CardDescription>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
