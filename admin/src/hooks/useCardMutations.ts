import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { authenticatedFetch } from "../lib/client"

interface CardFormData {
  title: string
  description: string
  imageKey: string | null
  isActive: boolean
}

export function useCardMutations() {
  const queryClient = useQueryClient()

  const createMutation = useMutation({
    async mutationFn(data: CardFormData) {
      const res = await authenticatedFetch("/admin/cards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error("Failed to create card")
      return await res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cards"] })
      queryClient.invalidateQueries({ queryKey: ["stats"] })
      toast.success("カードを追加しました")
    },
    onError: () => {
      toast.error("カードの追加に失敗しました")
    },
  })

  const updateMutation = useMutation({
    async mutationFn(data: { id: number } & CardFormData) {
      const { id, ...updateData } = data
      const res = await authenticatedFetch(`/admin/cards/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      })
      if (!res.ok) throw new Error("Failed to update card")
      return await res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cards"] })
      queryClient.invalidateQueries({ queryKey: ["stats"] })
      toast.success("カードを更新しました")
    },
    onError: () => {
      toast.error("カードの更新に失敗しました")
    },
  })

  const deleteMutation = useMutation({
    async mutationFn(id: number) {
      const res = await authenticatedFetch(`/admin/cards/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete card")
      return await res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cards"] })
      queryClient.invalidateQueries({ queryKey: ["stats"] })
      toast.success("カードを削除しました")
    },
    onError: () => {
      toast.error("カードの削除に失敗しました")
    },
  })

  const bulkDeleteMutation = useMutation({
    async mutationFn(ids: number[]) {
      const res = await authenticatedFetch("/admin/cards/bulk-delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids }),
      })
      if (!res.ok) throw new Error("Failed to bulk delete cards")
      return await res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cards"] })
      queryClient.invalidateQueries({ queryKey: ["stats"] })
      toast.success("選択したカードを削除しました")
    },
    onError: () => {
      toast.error("カードの一括削除に失敗しました")
    },
  })

  return {
    createMutation,
    updateMutation,
    deleteMutation,
    bulkDeleteMutation,
  }
}
