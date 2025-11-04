import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { Textarea } from "../ui/textarea"
import { Switch } from "../ui/switch"
import { Button } from "../ui/button"
import { ImageUpload } from "../ImageUpload"
import { getImageUrl } from "../../lib/images"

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

interface CardFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  card: CardData | null // null = 追加モード, CardData = 編集モード
  onSubmit: (formData: {
    title: string
    description: string
    imageKey: string | null
    isActive: boolean
  }) => void
  isSubmitting: boolean
}

export function CardFormDialog({
  open,
  onOpenChange,
  card,
  onSubmit,
  isSubmitting,
}: CardFormDialogProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    imageKey: null as string | null,
    isActive: true,
  })

  // カードデータが変更されたらフォームを更新
  useEffect(() => {
    if (card) {
      setFormData({
        title: card.title,
        description: card.description,
        imageKey: card.imageKey,
        isActive: card.isActive,
      })
    } else {
      setFormData({
        title: "",
        description: "",
        imageKey: null,
        isActive: true,
      })
    }
  }, [card])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  const isEditMode = card !== null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "カードを編集" : "カードを追加"}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "カードの情報を編集してください。"
              : "新しいカードの情報を入力してください。"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">タイトル</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">説明</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    description: e.target.value,
                  })
                }
                rows={4}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>画像（オプション）</Label>
              <ImageUpload
                imageUrl={getImageUrl(formData.imageKey)}
                onUpload={(key) => setFormData({ ...formData, imageKey: key })}
                onRemove={() => setFormData({ ...formData, imageKey: null })}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, isActive: checked })
                }
              />
              <Label htmlFor="isActive">アクティブ</Label>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? `${isEditMode ? "更新" : "追加"}中...`
                : isEditMode
                  ? "更新"
                  : "追加"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
