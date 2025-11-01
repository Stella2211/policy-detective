import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Plus, Lock, Users } from "lucide-react"
import { Button } from "../components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Switch } from "../components/ui/switch"
import { client } from "../lib/client"
import { getUserId } from "../lib/userId"

export const Route = createFileRoute("/rooms/")({
  component: RoomsPage,
})

function RoomsPage() {
  const navigate = useNavigate()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [roomName, setRoomName] = useState("")
  const [isPublic, setIsPublic] = useState(true)
  const [password, setPassword] = useState("")
  const [isCreating, setIsCreating] = useState(false)

  // ルーム一覧を取得
  const { data: rooms, isLoading } = useQuery({
    queryKey: ["rooms"],
    async queryFn() {
      const res = await client.rooms.$get()
      if (!res.ok) throw new Error("Failed to fetch rooms")
      return await res.json()
    },
    refetchInterval: 3000, // 3秒ごとに自動更新
  })

  // 部屋を作成
  const handleCreateRoom = async () => {
    if (!roomName.trim()) return

    setIsCreating(true)
    try {
      const userId = getUserId()
      const res = await client.rooms.$post({
        json: {
          name: roomName,
          isPublic,
          password: isPublic ? undefined : password,
          hostPlayerId: userId, // ホストプレイヤーIDを送信
        },
      })

      if (!res.ok) throw new Error("Failed to create room")

      const room = await res.json()
      setIsCreateDialogOpen(false)
      setRoomName("")
      setPassword("")
      // 作成した部屋に移動
      navigate({ to: "/rooms/$id", params: { id: room.id } })
    } catch (error) {
      console.error("Failed to create room:", error)
      alert("部屋の作成に失敗しました")
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">ルーム一覧</h1>
            <p className="text-gray-600 mt-2">
              参加したいルームを選ぶか、新しくルームを作成してください
            </p>
          </div>

          <Dialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
          >
            <DialogTrigger asChild>
              <Button size="lg" className="gap-2">
                <Plus className="w-5 h-5" />
                ルームを作成
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>新しいルームを作成</DialogTitle>
                <DialogDescription>
                  ルーム名を入力して、公開設定を選択してください。
                  あなたが自動的に政治家役となります。
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="room-name">ルーム名</Label>
                  <Input
                    id="room-name"
                    placeholder="例: 初心者歓迎ルーム"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !isCreating) {
                        handleCreateRoom()
                      }
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="public-switch">公開ルーム</Label>
                    <p className="text-sm text-gray-500">
                      誰でも参加できるようにする
                    </p>
                  </div>
                  <Switch
                    id="public-switch"
                    checked={isPublic}
                    onCheckedChange={setIsPublic}
                  />
                </div>

                {!isPublic && (
                  <div className="space-y-2">
                    <Label htmlFor="password">パスワード</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="パスワードを入力"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                  disabled={isCreating}
                >
                  キャンセル
                </Button>
                <Button
                  onClick={handleCreateRoom}
                  disabled={!roomName.trim() || isCreating}
                >
                  {isCreating ? "作成中..." : "作成"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">読み込み中...</p>
          </div>
        ) : rooms && rooms.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room) => (
              <Card
                key={room.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() =>
                  navigate({ to: "/rooms/$id", params: { id: room.id } })
                }
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {!room.isPublic && (
                      <Lock className="w-4 h-4 text-gray-500" />
                    )}
                    {room.name}
                  </CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    最大 {room.maxPlayers} 人
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      {room.isPublic ? "公開" : "パスワード保護"}
                    </span>
                    <Button size="sm">参加する</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-500">
                現在マッチング中のルームはありません
              </p>
              <p className="text-sm text-gray-400 mt-2">
                新しくルームを作成してみましょう
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
