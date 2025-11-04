import { createFileRoute } from "@tanstack/react-router"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "../lib/client"
import { useState } from "react"
import { Button } from "../components/ui/button"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { useCardMutations } from "../hooks/useCardMutations"
import { CardFormDialog } from "../components/cards/CardFormDialog"
import { CardGrid } from "../components/cards/CardGrid"
import { BulkUploadDialog } from "../components/cards/BulkUploadDialog"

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

  const { data: cards, isLoading } = useQuery({
    queryKey: ["cards"],
    async queryFn() {
      const res = await client.cards.$get()
      if (!res.ok) throw new Error("Failed to fetch cards")
      return await res.json()
    },
  })

  const { createMutation, updateMutation, deleteMutation } = useCardMutations()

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

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">カード管理</h1>
          <div className="flex gap-2">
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
          </div>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border rounded-lg p-6">
                <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
                <div className="h-4 bg-gray-200 rounded animate-pulse" />
              </div>
            ))}
          </div>
        )}

        {!isLoading && cards && (
          <CardGrid
            cards={cards}
            onEdit={(card) => {
              setEditingCard(card)
            }}
            onDelete={(id) => deleteMutation.mutate(id)}
            isDeleting={deleteMutation.isPending}
          />
        )}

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
          isSubmitting={
            createMutation.isPending || updateMutation.isPending
          }
        />
      </div>
    </div>
  )
}
