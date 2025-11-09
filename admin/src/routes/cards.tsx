import { createFileRoute } from "@tanstack/react-router"
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "../lib/client"
import { useState } from "react"
import { Button } from "../components/ui/button"
import { Plus, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { useCardMutations } from "../hooks/useCardMutations"
import { CardFormDialog } from "../components/cards/CardFormDialog"
import { CardGrid } from "../components/cards/CardGrid"
import { BulkUploadDialog } from "../components/cards/BulkUploadDialog"
import { CardFrameSettings } from "../components/cards/CardFrameSettings"
import { IMAGES_BASE_URL } from "../config/constants"

export const Route = createFileRoute("/cards")({ component: CardsPage })

type CardData = {
  id: number
  title: string
  description: string
  imageKey: string | null
  imageUrl: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

function CardsPage() {
  const queryClient = useQueryClient()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isBulkUploadDialogOpen, setIsBulkUploadDialogOpen] = useState(false)
  const [editingCard, setEditingCard] = useState<CardData | null>(null)
  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const { data: cards } = useSuspenseQuery({
    queryKey: ["cards"],
    async queryFn() {
      const res = await client.cards.$get()
      if (!res.ok) throw new Error("Failed to fetch cards")
      return await res.json()
    },
  })

  const { data: frameImageSetting } = useSuspenseQuery({
    queryKey: ["settings", "card_frame_image_key"],
    async queryFn() {
      const res = await client.settings[":key"].$get({
        param: { key: "card_frame_image_key" },
      })
      if (!res.ok) throw new Error("Failed to fetch frame image setting")
      return await res.json()
    },
  })

  const frameImageUrl = frameImageSetting?.value
    ? `${IMAGES_BASE_URL}/${frameImageSetting.value}`
    : null

  const { createMutation, updateMutation, deleteMutation, bulkDeleteMutation } =
    useCardMutations()

  const handleSubmit = (formData: {
    title: string
    description: string
    imageKey: string | null
    isActive: boolean
  }) => {
    if (editingCard) {
      updateMutation.mutate(
        { ...formData, id: editingCard.id },
        {
          onSuccess: () => {
            setEditingCard(null)
          },
        },
      )
    } else {
      createMutation.mutate(formData, {
        onSuccess: () => {
          setIsAddDialogOpen(false)
        },
      })
    }
  }

  const handleBulkUploadComplete = () => {
    queryClient.invalidateQueries({ queryKey: ["cards"] })
    queryClient.invalidateQueries({ queryKey: ["stats"] })
    setIsBulkUploadDialogOpen(false)
    toast.success("カードを一括アップロードしました")
  }

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      toast.error("削除するカードを選択してください")
      return
    }

    if (
      confirm(
        `選択した${selectedIds.length}件のカードを削除しますか？\nこの操作は取り消せません。`,
      )
    ) {
      bulkDeleteMutation.mutate(selectedIds, {
        onSuccess: () => {
          setSelectedIds([])
          setIsSelectionMode(false)
        },
      })
    }
  }

  const handleCancelSelection = () => {
    setSelectedIds([])
    setIsSelectionMode(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900">カード管理</h1>
          <div className="flex gap-2">
            {isSelectionMode ? (
              <>
                <Button variant="outline" onClick={handleCancelSelection}>
                  <X className="h-4 w-4 mr-2" />
                  キャンセル
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleBulkDelete}
                  disabled={
                    selectedIds.length === 0 || bulkDeleteMutation.isPending
                  }
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  選択を削除 ({selectedIds.length})
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => setIsSelectionMode(true)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  一括削除
                </Button>
                <BulkUploadDialog
                  open={isBulkUploadDialogOpen}
                  onOpenChange={setIsBulkUploadDialogOpen}
                  onComplete={handleBulkUploadComplete}
                />
                <Button
                  onClick={() => {
                    setEditingCard(null)
                    setIsAddDialogOpen(true)
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  新規追加
                </Button>
              </>
            )}
          </div>
        </div>

        <CardFrameSettings
          frameImageKey={frameImageSetting.value}
          onUpdate={() => {
            queryClient.invalidateQueries({
              queryKey: ["settings", "card_frame_image_key"],
            })
          }}
        />

        <CardGrid
          cards={cards}
          onEdit={(card) => {
            setEditingCard(card)
          }}
          onDelete={(id) => deleteMutation.mutate(id)}
          isDeleting={deleteMutation.isPending}
          selectedIds={isSelectionMode ? selectedIds : undefined}
          onSelectionChange={isSelectionMode ? setSelectedIds : undefined}
          frameImageUrl={frameImageUrl}
        />

        <CardFormDialog
          open={isAddDialogOpen || editingCard !== null}
          onOpenChange={(open) => {
            if (!open) {
              setIsAddDialogOpen(false)
              setEditingCard(null)
            }
          }}
          card={editingCard}
          onSubmit={handleSubmit}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
        />
      </div>
    </div>
  )
}
