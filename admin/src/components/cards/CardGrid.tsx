import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { Pencil, Trash2 } from "lucide-react"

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
}

export function CardGrid({
  cards,
  onEdit,
  onDelete,
  isDeleting,
  selectedIds = [],
  onSelectionChange,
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
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-gray-500">
            カードがまだありません。新規追加ボタンから追加してください。
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {cards.map((card) => (
        <Card key={card.id} className="relative">
          {isSelectionMode && (
            <div className="absolute top-4 left-4 z-10">
              <Checkbox
                checked={selectedIds.includes(card.id)}
                onCheckedChange={(checked) =>
                  handleCardSelect(card.id, checked === true)
                }
              />
            </div>
          )}
          <CardHeader className={isSelectionMode ? "pl-12" : ""}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-lg">{card.title}</CardTitle>
                <CardDescription className="mt-1">
                  {card.description}
                </CardDescription>
              </div>
              <div
                className={`px-2 py-1 rounded text-xs font-medium ${
                  card.isActive
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {card.isActive ? "有効" : "無効"}
              </div>
            </div>
          </CardHeader>
          <CardContent className={isSelectionMode ? "pl-12" : ""}>
            {card.imageUrl && (
              <img
                src={card.imageUrl}
                alt={card.title}
                className="w-full h-48 object-cover rounded-lg mb-4"
              />
            )}
            {!isSelectionMode && (
              <div className="flex gap-2">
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
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
