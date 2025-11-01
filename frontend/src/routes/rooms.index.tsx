import { createFileRoute, Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Plus, Users, Lock, Loader2 } from "lucide-react"
import { client } from "../lib/client"
import { Button } from "../components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { Badge } from "../components/ui/badge"
import { CreateRoomDialog } from "../components/CreateRoomDialog"

export const Route = createFileRoute("/rooms/")({ component: RoomsPage })

function RoomsPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  const {
    data: rooms,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["rooms"],
    async queryFn() {
      const res = await client.rooms.$get()
      if (!res.ok) {
        throw new Error("Failed to fetch rooms")
      }
      return await res.json()
    },
  })

  const handleRoomCreated = () => {
    setIsCreateDialogOpen(false)
    refetch()
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">ルーム一覧</h1>
            <p className="text-gray-600">
              参加したいルームを選ぶか、新しいルームを作成してください
            </p>
          </div>
          <Button
            size="lg"
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-5 h-5 mr-2" />
            ルームを作成
          </Button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p className="text-red-600 text-lg">エラーが発生しました</p>
            <Button
              onClick={() => refetch()}
              className="mt-4 bg-blue-600 hover:bg-blue-700"
            >
              再読み込み
            </Button>
          </div>
        )}

        {rooms && rooms.length === 0 && (
          <div className="text-center py-20">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 text-lg mb-4">まだルームがありません</p>
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              最初のルームを作成
            </Button>
          </div>
        )}

        {rooms && rooms.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <Card
                key={room.id}
                className="bg-white border-gray-200 hover:border-blue-400 hover:shadow-lg transition-all duration-300"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-gray-900 text-xl">
                      {room.name}
                    </CardTitle>
                    {!room.isPublic && (
                      <Lock className="w-5 h-5 text-yellow-600" />
                    )}
                  </div>
                  <CardDescription className="text-gray-600">
                    <div className="flex items-center gap-2 mt-2">
                      <Users className="w-4 h-4" />
                      <span>最大 {room.maxPlayers} 人</span>
                    </div>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <Badge
                      variant={
                        room.status === "waiting" ? "default" : "secondary"
                      }
                      className={
                        room.status === "waiting"
                          ? "bg-green-100 text-green-700 border-green-300"
                          : room.status === "playing"
                            ? "bg-blue-100 text-blue-700 border-blue-300"
                            : "bg-gray-100 text-gray-700 border-gray-300"
                      }
                    >
                      {room.status === "waiting" && "待機中"}
                      {room.status === "playing" && "プレイ中"}
                      {room.status === "finished" && "終了"}
                    </Badge>
                    <Link to="/rooms/$id" params={{ id: room.id }}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-blue-400 text-blue-600 hover:bg-blue-50"
                      >
                        参加する
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <CreateRoomDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={handleRoomCreated}
      />
    </div>
  )
}
