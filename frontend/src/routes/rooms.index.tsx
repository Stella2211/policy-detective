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
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">ルーム一覧</h1>
            <p className="text-gray-400">
              参加したいルームを選ぶか、新しいルームを作成してください
            </p>
          </div>
          <Button
            size="lg"
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-600 text-white"
          >
            <Plus className="w-5 h-5 mr-2" />
            ルームを作成
          </Button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p className="text-red-400 text-lg">エラーが発生しました</p>
            <Button
              onClick={() => refetch()}
              className="mt-4 bg-cyan-500 hover:bg-cyan-600"
            >
              再読み込み
            </Button>
          </div>
        )}

        {rooms && rooms.length === 0 && (
          <div className="text-center py-20">
            <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg mb-4">まだルームがありません</p>
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-cyan-500 hover:bg-cyan-600"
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
                className="bg-slate-800/50 backdrop-blur-sm border-slate-700 hover:border-cyan-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-white text-xl">
                      {room.name}
                    </CardTitle>
                    {!room.isPublic && (
                      <Lock className="w-5 h-5 text-yellow-400" />
                    )}
                  </div>
                  <CardDescription className="text-gray-400">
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
                          ? "bg-green-500/20 text-green-400 border-green-500/50"
                          : room.status === "playing"
                            ? "bg-blue-500/20 text-blue-400 border-blue-500/50"
                            : "bg-gray-500/20 text-gray-400 border-gray-500/50"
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
                        className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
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
