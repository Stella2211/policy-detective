import { Star } from "lucide-react"
import { cn } from "../../lib/utils"
import { PolicyCard } from "./PolicyCard"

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
  myRole?: "politician" | "detective" | null
  gameStatus?:
    | "matching"
    | "card_selecting"
    | "questioning"
    | "finished"
    | "matching_failed"
  flaggedCardIds?: Set<number>
  onToggleFlag?: (cardId: number) => void
  frameImageUrl?: string | null
  columns?: {
    base?: number // モバイル（デフォルト: 2）
    sm?: number // タブレット（デフォルト: 2）
    lg?: number // ノートPC（デフォルト: 2）
    twoXl?: number // デスクトップ（デフォルト: 3）
  }
  layout?: "grid" | "horizontal-scroll" // レイアウトモード（デフォルト: "grid"）
}

export function CardGrid({
  cards,
  selectedCardId,
  guessedCardId,
  onCardClick,
  isClickable = false,
  myRole,
  gameStatus,
  flaggedCardIds = new Set(),
  onToggleFlag,
  frameImageUrl,
  columns = { base: 2, sm: 2, lg: 2, twoXl: 3 },
  layout = "grid",
}: CardGridProps) {
  const handleCardClick = (cardId: number) => {
    if (isClickable && onCardClick) {
      onCardClick(cardId)
    }
  }

  const handleToggleFlag = (event: React.MouseEvent, cardId: number) => {
    event.stopPropagation()
    onToggleFlag?.(cardId)
  }

  // 列数に応じたTailwindクラスを生成
  // Tailwindは動的なクラス名をサポートしないため、条件分岐で完全なクラス名を返す
  const getGridColsClass = () => {
    const base = columns.base || 2
    const sm = columns.sm || 2
    const lg = columns.lg || 2
    const twoXl = columns.twoXl || 3

    // ベースクラス
    const baseClasses = {
      1: "grid-cols-1",
      2: "grid-cols-2",
      3: "grid-cols-3",
      4: "grid-cols-4",
    }

    // smクラス
    const smClasses = {
      1: "sm:grid-cols-1",
      2: "sm:grid-cols-2",
      3: "sm:grid-cols-3",
      4: "sm:grid-cols-4",
    }

    // lgクラス
    const lgClasses = {
      1: "lg:grid-cols-1",
      2: "lg:grid-cols-2",
      3: "lg:grid-cols-3",
      4: "lg:grid-cols-4",
    }

    // xlクラス
    const twoXlClasses = {
      1: "2xl:grid-cols-1",
      2: "2xl:grid-cols-2",
      3: "2xl:grid-cols-3",
      4: "2xl:grid-cols-4",
    }

    return cn(
      "grid gap-4 max-w-[1280px] mx-auto",
      baseClasses[base as keyof typeof baseClasses] || "grid-cols-2",
      smClasses[sm as keyof typeof smClasses] || "sm:grid-cols-2",
      lgClasses[lg as keyof typeof lgClasses] || "lg:grid-cols-2",
      twoXlClasses[twoXl as keyof typeof twoXlClasses] || "2xl:grid-cols-3",
    )
  }

  // 横スクロールレイアウトの場合
  if (layout === "horizontal-scroll") {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
        {cards.map((card) => {
          const isSelected = selectedCardId === card.id
          const isGuessed = guessedCardId === card.id
          const isFlagged = flaggedCardIds.has(card.id)
          const showClickable =
            isClickable &&
            ((myRole === "politician" && gameStatus === "card_selecting") ||
              (myRole === "detective" && gameStatus === "questioning"))
          const canFlag = myRole === "detective" && gameStatus === "questioning"

          const getBadge = () => {
            if (gameStatus === "finished" && isSelected) {
              return { text: "正解", variant: "green" as const }
            }
            if (gameStatus === "finished" && isGuessed && !isSelected) {
              return { text: "推理", variant: "red" as const }
            }
            return null
          }

          const getRingColor = () => {
            if (gameStatus === "finished" && isSelected) return "green"
            if (gameStatus === "finished" && isGuessed && !isSelected)
              return "red"
            // 政治家が質問フェーズ中に選択したカードを表示
            if (
              myRole === "politician" &&
              gameStatus === "questioning" &&
              isSelected
            )
              return "green"
            return null
          }

          return (
            <button
              type="button"
              key={card.id}
              className={cn(
                "relative shrink-0 w-[280px] text-left transition-all duration-200 snap-center",
                showClickable &&
                  "cursor-pointer hover:scale-105 active:scale-95",
                !showClickable && "cursor-default",
              )}
              onClick={() => handleCardClick(card.id)}
              disabled={!showClickable}
            >
              {/* フラグアイコン（探偵用） */}
              {canFlag && onToggleFlag && (
                <button
                  type="button"
                  onClick={(e) => handleToggleFlag(e, card.id)}
                  className={cn(
                    "absolute top-6 right-6 z-10 p-1.5 rounded-full transition-all duration-200",
                    "bg-black/10 hover:bg-black/20 active:scale-90",
                    "shadow-lg backdrop-blur-sm",
                    isFlagged
                      ? "text-yellow-400 hover:text-yellow-300"
                      : "text-white hover:text-white/90",
                  )}
                  aria-label={isFlagged ? "フラグを外す" : "フラグを立てる"}
                >
                  <Star
                    className={cn(
                      "w-6 h-6 transition-all duration-200 drop-shadow-md",
                      isFlagged && "fill-current",
                    )}
                  />
                </button>
              )}

              <PolicyCard
                title={card.title}
                description={card.description}
                imageUrl={card.imageUrl}
                frameImageUrl={frameImageUrl}
                ringColor={getRingColor()}
                badge={getBadge()}
              />
            </button>
          )
        })}
      </div>
    )
  }

  // グリッドレイアウト（デフォルト）
  return (
    <div className={getGridColsClass()}>
      {cards.map((card) => {
        const isSelected = selectedCardId === card.id
        const isGuessed = guessedCardId === card.id
        const isFlagged = flaggedCardIds.has(card.id)
        const showClickable =
          isClickable &&
          ((myRole === "politician" && gameStatus === "card_selecting") ||
            (myRole === "detective" && gameStatus === "questioning"))
        const canFlag = myRole === "detective" && gameStatus === "questioning"

        const getBadge = () => {
          if (gameStatus === "finished" && isSelected) {
            return { text: "正解", variant: "green" as const }
          }
          if (gameStatus === "finished" && isGuessed && !isSelected) {
            return { text: "推理", variant: "red" as const }
          }
          return null
        }

        const getRingColor = () => {
          if (gameStatus === "finished" && isSelected) return "green"
          if (gameStatus === "finished" && isGuessed && !isSelected)
            return "red"
          // 政治家が質問フェーズ中に選択したカードを表示
          if (
            myRole === "politician" &&
            gameStatus === "questioning" &&
            isSelected
          )
            return "green"
          return null
        }

        return (
          <button
            type="button"
            key={card.id}
            className={cn(
              "relative w-full text-left transition-all duration-200",
              showClickable && "cursor-pointer hover:scale-105 active:scale-95",
              !showClickable && "cursor-default",
            )}
            onClick={() => handleCardClick(card.id)}
            disabled={!showClickable}
          >
            {/* フラグアイコン（探偵用） */}
            {canFlag && onToggleFlag && (
              <button
                type="button"
                onClick={(e) => handleToggleFlag(e, card.id)}
                className={cn(
                  "absolute top-6 right-6 z-10 p-1.5 rounded-full transition-all duration-200",
                  "bg-black/10 hover:bg-black/20 active:scale-90",
                  "shadow-lg backdrop-blur-sm",
                  isFlagged
                    ? "text-yellow-400 hover:text-yellow-300"
                    : "text-white hover:text-white/90",
                )}
                aria-label={isFlagged ? "フラグを外す" : "フラグを立てる"}
              >
                <Star
                  className={cn(
                    "w-6 h-6 transition-all duration-200 drop-shadow-md",
                    isFlagged && "fill-current",
                  )}
                />
              </button>
            )}

            <PolicyCard
              title={card.title}
              description={card.description}
              imageUrl={card.imageUrl}
              frameImageUrl={frameImageUrl}
              ringColor={getRingColor()}
              badge={getBadge()}
            />
          </button>
        )
      })}
    </div>
  )
}
