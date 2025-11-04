import { createFileRoute } from "@tanstack/react-router"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { authenticatedFetch, client } from "../lib/client"
import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { Button } from "../components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Textarea } from "../components/ui/textarea"
import { Switch } from "../components/ui/switch"
import { Plus, Pencil, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { ImageUpload } from "../components/ImageUpload"
import { BulkCardUpload } from "../components/BulkCardUpload"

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
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    imageKey: null as string | null,
    isActive: true,
  })

  const { data: cards, isLoading } = useQuery({
    queryKey: ["cards"],
    async queryFn() {
      const res = await client.cards.$get()
      if (!res.ok) throw new Error("Failed to fetch cards")
      return await res.json()
    },
  })

  const createMutation = useMutation({
    async mutationFn(data: typeof formData) {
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
      setIsAddDialogOpen(false)
      resetForm()
      toast.success("カードを追加しました")
    },
    onError: () => {
      toast.error("カードの追加に失敗しました")
    },
  })

  const updateMutation = useMutation({
    async mutationFn(data: { id: number } & typeof formData) {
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
      setEditingCard(null)
      resetForm()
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

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      imageKey: null,
      isActive: true,
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingCard) {
      updateMutation.mutate({ ...formData, id: editingCard.id })
    } else {
      createMutation.mutate(formData)
    }
  }

  const handleEdit = (card: CardData) => {
    setEditingCard(card)
    setFormData({
      title: card.title,
      description: card.description,
      imageKey: card.imageKey,
      isActive: card.isActive,
    })
  }

  const handleDelete = (id: number) => {
    if (confirm("本当にこのカードを削除しますか？")) {
      deleteMutation.mutate(id)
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
            <Dialog
              open={isBulkUploadDialogOpen}
              onOpenChange={setIsBulkUploadDialogOpen}
            >
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Upload className="h-4 w-4 mr-2" />
                  一括アップロード
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>カードを一括アップロード</DialogTitle>
                  <DialogDescription>
                    ZIPファイルをアップロードして、複数のカードを一度に追加できます。
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <BulkCardUpload onComplete={handleBulkUploadComplete} />
                </div>
                <div className="text-sm text-gray-600 bg-blue-50 p-4 rounded-lg">
                  <p className="font-medium mb-2">ZIPファイルの構造:</p>
                  <pre className="text-xs bg-white p-2 rounded border overflow-x-auto">
                    {`cards.zip
├── cards.json (または cards.csv)
└── images/
    ├── card1.jpg
    ├── card2.jpg
    └── ...`}
                  </pre>
                  <p className="mt-2 text-xs">
                    <strong>cards.json:</strong> [{"{"}"title": "...",
                    "description": "...", "imagePath": "images/card1.jpg"{"}"}]
                    <br />
                    <strong>cards.csv:</strong> title,description,imagePath
                  </p>
                </div>
              </DialogContent>
            </Dialog>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={() => {
                    resetForm()
                    setEditingCard(null)
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  新規追加
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>カードを追加</DialogTitle>
                  <DialogDescription>
                    新しいカードの情報を入力してください。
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
                        imageUrl={
                          formData.imageKey
                            ? `${import.meta.env.MODE === "production" ? "https://images.policy-detective.starry-night.dev" : "http://localhost:3002"}/${formData.imageKey}`
                            : null
                        }
                        onUpload={(key) =>
                          setFormData({ ...formData, imageKey: key })
                        }
                        onRemove={() =>
                          setFormData({ ...formData, imageKey: null })
                        }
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
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? "追加中..." : "追加"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                </CardHeader>
              </Card>
            ))}
          </div>
        )}

        {!isLoading && cards && cards.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-500">
                カードがまだありません。新規追加ボタンから追加してください。
              </p>
            </CardContent>
          </Card>
        )}

        {!isLoading && cards && cards.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cards.map((card) => (
              <Card key={card.id}>
                <CardHeader>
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
                <CardContent>
                  {card.imageUrl && (
                    <img
                      src={card.imageUrl}
                      alt={card.title}
                      className="w-full h-48 object-cover rounded-lg mb-4"
                    />
                  )}
                  <div className="flex gap-2">
                    <Dialog
                      open={editingCard?.id === card.id}
                      onOpenChange={(open) => {
                        if (!open) {
                          setEditingCard(null)
                          resetForm()
                        }
                      }}
                    >
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleEdit(card)}
                        >
                          <Pencil className="h-4 w-4 mr-2" />
                          編集
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>カードを編集</DialogTitle>
                          <DialogDescription>
                            カードの情報を編集してください。
                          </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit}>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label htmlFor="edit-title">タイトル</Label>
                              <Input
                                id="edit-title"
                                value={formData.title}
                                onChange={(e) =>
                                  setFormData({
                                    ...formData,
                                    title: e.target.value,
                                  })
                                }
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="edit-description">説明</Label>
                              <Textarea
                                id="edit-description"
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
                                imageUrl={
                                  formData.imageKey
                                    ? `${import.meta.env.MODE === "production" ? "https://images.policy-detective.starry-night.dev" : "http://localhost:3002"}/${formData.imageKey}`
                                    : null
                                }
                                onUpload={(key) =>
                                  setFormData({ ...formData, imageKey: key })
                                }
                                onRemove={() =>
                                  setFormData({ ...formData, imageKey: null })
                                }
                              />
                            </div>
                            <div className="flex items-center space-x-2">
                              <Switch
                                id="edit-isActive"
                                checked={formData.isActive}
                                onCheckedChange={(checked) =>
                                  setFormData({
                                    ...formData,
                                    isActive: checked,
                                  })
                                }
                              />
                              <Label htmlFor="edit-isActive">アクティブ</Label>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button
                              type="submit"
                              disabled={updateMutation.isPending}
                            >
                              {updateMutation.isPending ? "更新中..." : "更新"}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleDelete(card.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      削除
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
