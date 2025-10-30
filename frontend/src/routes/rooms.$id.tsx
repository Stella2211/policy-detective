import { createFileRoute, Link } from "@tanstack/react-router"
import { useQuery, useMutation } from "@tanstack/react-query"
import { useState } from "react"
import { ArrowLeft, Users, Lock, Loader2 } from "lucide-react"
import { client } from "../lib/client"
import { Button } from "../components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Badge } from "../components/ui/badge"
import { GamePlay } from "../components/game/GamePlay"

export const Route = createFileRoute("/rooms/$id")({
  component: RoomDetailPage,
})

function RoomDetailPage() {
  const { id } = Route.useParams()
  const [displayName, setDisplayName] = useState("")
  const [password, setPassword] = useState("")
  const [hasJoined, setHasJoined] = useState(false)
  const [joinedDisplayName, setJoinedDisplayName] = useState("")

  const {
    data: room,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["room", id],
    async queryFn() {
      const res = await client.rooms[":id"].$get({
        param: { id },
      })
      if (!res.ok) {
        throw new Error("ルームが見つかりません")
      }
      return await res.json()
    },
  })

  const joinRoomMutation = useMutation({
    async mutationFn(data: { displayName: string; password?: string }) {
      const res = await client.rooms[":id"].join.$post({
        param: { id },
        json: data,
      })
      if (!res.ok) {
        const error = await res.text()
        throw new Error(error || "参加に失敗しました")
      }
      return await res.json()
    },
    onSuccess: (data) => {
      // 参加成功時にゲームプレイ画面に切り替え
      setJoinedDisplayName(displayName.trim())
      setHasJoined(true)
    },
  })

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault()

    if (!displayName.trim()) {
      return
    }

    joinRoomMutation.mutate({
      displayName: displayName.trim(),
      password: room?.isPublic ? undefined : password,
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    )
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
        <div className="max-w-3xl mx-auto px-6 py-12">
          <Link to="/rooms">
            <Button
              variant="ghost"
              className="mb-6 text-gray-400 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              ルーム一覧に戻る
            </Button>
          </Link>
          <div className="text-center py-20">
            <p className="text-red-400 text-lg mb-4">
              {error?.message || "ルームが見つかりません"}
            </p>
            <Link to="/rooms">
              <Button className="bg-cyan-500 hover:bg-cyan-600">
                ルーム一覧に戻る
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // 参加済みの場合はゲームプレイ画面を表示
  if (hasJoined && room.cards) {
    return (
      <GamePlay
        roomId={id}
        roomName={room.name}
        displayName={joinedDisplayName}
        cards={room.cards}
      />
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/rooms">
          <Button
            variant="ghost"
            className="mb-6 text-gray-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            ルーム一覧に戻る
          </Button>
        </Link>

        <div className="space-y-6">
          <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-white text-3xl mb-2">
                    {room.name}
                  </CardTitle>
                  <CardDescription className="text-gray-400 flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      <span>最大 {room.maxPlayers} 人</span>
                    </div>
                    {!room.isPublic && (
                      <div className="flex items-center gap-2 text-yellow-400">
                        <Lock className="w-4 h-4" />
                        <span>パスワード保護</span>
                      </div>
                    )}
                  </CardDescription>
                </div>
                <Badge
                  variant={room.status === "waiting" ? "default" : "secondary"}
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
              </div>
            </CardHeader>
          </Card>

          {room.status === "waiting" && (
            <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-xl">
                  ルームに参加
                </CardTitle>
                <CardDescription className="text-gray-400">
                  表示名を入力して参加してください
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleJoinRoom} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="displayName">表示名</Label>
                    <Input
                      id="displayName"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="例: プレイヤー1"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>

                  {!room.isPublic && (
                    <div className="space-y-2">
                      <Label htmlFor="password">パスワード</Label>
                      <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="ルームのパスワード"
                        className="bg-slate-900 border-slate-700 text-white"
                        required
                      />
                    </div>
                  )}

                  {joinRoomMutation.isError && (
                    <p className="text-sm text-red-400">
                      {joinRoomMutation.error?.message ||
                        "エラーが発生しました"}
                    </p>
                  )}

                  <Button
                    type="submit"
                    className="w-full bg-cyan-500 hover:bg-cyan-600"
                    disabled={joinRoomMutation.isPending}
                  >
                    {joinRoomMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        参加中...
                      </>
                    ) : (
                      "参加する"
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {room.status === "playing" && (
            <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700">
              <CardContent className="pt-6">
                <p className="text-center text-gray-400">
                  このルームは現在プレイ中です。
                  <br />
                  ゲームが終了するまでお待ちください。
                </p>
              </CardContent>
            </Card>
          )}

          {room.status === "finished" && (
            <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700">
              <CardContent className="pt-6">
                <p className="text-center text-gray-400">
                  このルームは終了しました。
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
