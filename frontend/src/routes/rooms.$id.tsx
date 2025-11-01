import { createFileRoute, Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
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
import { GamePlay } from "../components/game/GamePlay"
import { MatchingScreen } from "../components/game/MatchingScreen"
import { CardSelectionScreen } from "../components/game/CardSelectionScreen"
import { useGameWebSocket } from "../hooks/useGameWebSocket"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog"

export const Route = createFileRoute("/rooms/$id")({
  component: RoomDetailPage,
})

function RoomDetailPage() {
  const { id } = Route.useParams()
  const [displayName, setDisplayName] = useState("")
  const [password, setPassword] = useState("")
  const [hasJoined, setHasJoined] = useState(false)
  const [joinedDisplayName, setJoinedDisplayName] = useState("")
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false)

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

  // WebSocket接続
  const {
    isConnected,
    connectionError,
    myRole,
    players,
    gameState,
    startMatchingEnd,
    selectCard,
    askQuestion,
    answerQuestion,
    guessCard,
    disconnect,
  } = useGameWebSocket({
    roomId: id,
    displayName: joinedDisplayName,
    onClose: () => {
      setShowDisconnectDialog(true)
    },
  })

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault()

    if (!displayName.trim()) {
      return
    }

    // TODO: パスワード検証が必要な場合はAPIで確認
    setJoinedDisplayName(displayName.trim())
    setHasJoined(true)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    )
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
        <div className="max-w-3xl mx-auto px-6 py-12">
          <Link to="/rooms">
            <Button
              variant="ghost"
              className="mb-6 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              ルーム一覧に戻る
            </Button>
          </Link>
          <div className="text-center py-20">
            <p className="text-red-600 text-lg mb-4">
              {error?.message || "ルームが見つかりません"}
            </p>
            <Link to="/rooms">
              <Button className="bg-blue-600 hover:bg-blue-700">
                ルーム一覧に戻る
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // まだ参加していない場合は参加フォームを表示
  if (!hasJoined) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
        <div className="max-w-3xl mx-auto px-6 py-12">
          <Link to="/rooms">
            <Button
              variant="ghost"
              className="mb-6 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              ルーム一覧に戻る
            </Button>
          </Link>

          <div className="space-y-6">
            <Card className="bg-white border-gray-200 shadow-md">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-gray-900 text-3xl mb-2">
                      {room.name}
                    </CardTitle>
                    <CardDescription className="text-gray-600 flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        <span>最大 {room.maxPlayers} 人</span>
                      </div>
                      {!room.isPublic && (
                        <div className="flex items-center gap-2 text-yellow-600">
                          <Lock className="w-4 h-4" />
                          <span>パスワード保護</span>
                        </div>
                      )}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>

            <Card className="bg-white border-gray-200 shadow-md">
              <CardHeader>
                <CardTitle className="text-gray-900 text-xl">
                  ルームに参加
                </CardTitle>
                <CardDescription className="text-gray-600">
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
                      className="bg-white border-gray-300 text-gray-900"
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
                        className="bg-white border-gray-300 text-gray-900"
                        required
                      />
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    参加する
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // WebSocket接続中の場合、ゲーム状態に応じて画面を切り替え
  if (!isConnected || !gameState) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50 flex items-center justify-center">
        <Card>
          <CardContent className="pt-6 text-center">
            <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin text-blue-600" />
            <p className="text-gray-600">接続中...</p>
            {connectionError && (
              <p className="text-red-600 text-sm mt-2">{connectionError}</p>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  const isHost =
    players.find((p) => p.displayName === joinedDisplayName)?.isHost || false

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* ヘッダー */}
        <div className="mb-6">
          <Link to="/rooms">
            <Button
              variant="ghost"
              className="mb-4 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              ルーム一覧に戻る
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">{room.name}</h1>
          <p className="text-gray-600 mt-1">
            役割:{" "}
            {myRole === "politician"
              ? "政治家"
              : myRole === "detective"
                ? "探偵"
                : "観戦者"}
          </p>
        </div>

        {/* ゲーム状態に応じた画面切り替え */}
        {gameState.status === "matching" && (
          <MatchingScreen
            players={players}
            isHost={isHost}
            onStartGame={startMatchingEnd}
          />
        )}

        {gameState.status === "card_selecting" && room.cards && (
          <CardSelectionScreen
            cards={room.cards}
            isPolitician={myRole === "politician"}
            onSelectCard={selectCard}
          />
        )}

        {gameState.status === "questioning" && room.cards && (
          <GamePlay
            roomId={id}
            roomName={room.name}
            displayName={joinedDisplayName}
            cards={room.cards}
            isConnected={isConnected}
            connectionError={connectionError}
            myPlayerId={null}
            myRole={myRole}
            players={players}
            gameState={gameState}
            selectCard={selectCard}
            askQuestion={askQuestion}
            answerQuestion={answerQuestion}
            guessCard={guessCard}
            disconnect={disconnect}
          />
        )}

        {gameState.status === "finished" && (
          <Card>
            <CardHeader>
              <CardTitle>ゲーム終了</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <p className="text-2xl font-bold mb-4">
                  {gameState.result === "detective_win"
                    ? "探偵の勝利！"
                    : "政治家の勝利！"}
                </p>
                <p className="text-gray-600 mb-6">
                  {gameState.result === "detective_win"
                    ? "探偵役がカードを正しく推理しました！"
                    : "探偵役は正解できませんでした。"}
                </p>
                {gameState.selectedCardId && room.cards && (
                  <div className="mb-4">
                    <p className="text-sm text-gray-500 mb-2">
                      選ばれたカード:
                    </p>
                    <p className="text-lg font-semibold">
                      {
                        room.cards.find(
                          (c) => c.id === gameState.selectedCardId,
                        )?.title
                      }
                    </p>
                  </div>
                )}
                <Link to="/rooms">
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    ルーム一覧に戻る
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* 切断ダイアログ */}
      <Dialog
        open={showDisconnectDialog}
        onOpenChange={setShowDisconnectDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>接続が切断されました</DialogTitle>
            <DialogDescription>
              サーバーとの接続が切断されました。ページをリロードしてください。
            </DialogDescription>
          </DialogHeader>
          <Button
            onClick={() => window.location.reload()}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            リロード
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}
