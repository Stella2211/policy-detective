import { Pencil, Trash2 } from "lucide-react"
import { cn } from "../../lib/utils"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { PolicyCard } from "./PolicyCard"

interface CardData {
  id: number
  title: string
  description: string
  imageKey: string | null
  imageUrl: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface CardGridProps {
  cards: CardData[]
  onEdit: (card: CardData) => void
  onDelete: (id: number) => void
  isDeleting: boolean
  selectedIds?: number[]
  onSelectionChange?: (ids: number[]) => void
  frameImageUrl?: string | null
}

export function CardGrid({
  cards,
  onEdit,
  onDelete,
  isDeleting,
  selectedIds = [],
  onSelectionChange,
  frameImageUrl,
}: CardGridProps) {
  const isSelectionMode = onSelectionChange !== undefined

  const handleCardSelect = (id: number, checked: boolean) => {
    if (!onSelectionChange) return

    if (checked) {
      onSelectionChange([...selectedIds, id])
    } else {
      onSelectionChange(selectedIds.filter((selectedId) => selectedId !== id))
    }
  }
  if (cards.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-md">
        <div className="py-12 text-center">
          <p className="text-gray-500">
            カードがまだありません。新規追加ボタンから追加してください。
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card) => (
        <div key={card.id} className="relative">
          {/* チェックボックス（選択モード時） */}
          {isSelectionMode && (
            <div className="absolute top-2 left-2 z-20">
              <Checkbox
                checked={selectedIds.includes(card.id)}
                onCheckedChange={(checked) =>
                  handleCardSelect(card.id, checked === true)
                }
              />
            </div>
          )}

          {/* ステータスバッジ */}
          <div className="absolute top-2 right-2 z-20">
            <div
              className={cn(
                "px-2 py-1 rounded text-xs font-medium shadow-sm",
                card.isActive
                  ? "bg-green-100 text-green-800"
                  : "bg-gray-100 text-gray-800",
              )}
            >
              {card.isActive ? "有効" : "無効"}
            </div>
          </div>

          {/* PolicyCard */}
          <PolicyCard
            title={card.title}
            description={card.description}
            imageUrl={card.imageUrl}
            frameImageUrl={frameImageUrl}
          />

          {/* 編集・削除ボタン（通常モード時） */}
          {!isSelectionMode && (
            <div className="flex gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => onEdit(card)}
              >
                <Pencil className="h-4 w-4 mr-2" />
                編集
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="flex-1"
                onClick={() => {
                  if (confirm("本当にこのカードを削除しますか？")) {
                    onDelete(card.id)
                  }
                }}
                disabled={isDeleting}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                削除
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
