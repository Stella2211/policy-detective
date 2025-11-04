import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { ArrowLeft, Loader2, Copy, Check } from "lucide-react"
import { client } from "../lib/client"
import { Button } from "../components/ui/button"
import { Card, CardContent } from "../components/ui/card"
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
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    password?: string
    isNewRoom?: boolean
    displayName?: string
  } => {
    return {
      password: (search.password as string) || undefined,
      isNewRoom: (search.isNewRoom as boolean) || undefined,
      displayName: (search.displayName as string) || undefined,
    }
  },
  component: RoomDetailPage,
})

function RoomDetailPage() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const search = Route.useSearch()
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false)
  const [copiedPassword, setCopiedPassword] = useState(false)

  // searchからdisplayNameを取得（役職選択ダイアログから渡される）
  const [displayName] = useState(search.displayName || "")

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
    myPlayerId,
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
    displayName: displayName || "プレイヤー",
    onClose: () => {
      setShowDisconnectDialog(true)
    },
  })

  // displayNameがない場合はトップページにリダイレクト
  useEffect(() => {
    if (!displayName) {
      navigate({ to: "/" })
    }
  }, [displayName, navigate])

  const handleCopyPassword = async () => {
    if (search.password) {
      await navigator.clipboard.writeText(search.password)
      setCopiedPassword(true)
      setTimeout(() => setCopiedPassword(false), 2000)
    }
  }

  const handleReturnToHome = () => {
    disconnect()
    navigate({ to: "/" })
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
          <Link to="/">
            <Button
              variant="ghost"
              className="mb-6 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              トップに戻る
            </Button>
          </Link>
          <div className="text-center py-20">
            <p className="text-red-600 text-lg mb-4">
              {error?.message || "ルームが見つかりません"}
            </p>
            <Link to="/">
              <Button className="bg-blue-600 hover:bg-blue-700">
                トップに戻る
              </Button>
            </Link>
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
          <CardContent className="pt-6 text-center space-y-4">
            <Loader2 className="w-12 h-12 mx-auto animate-spin text-blue-600" />
            <p className="text-gray-600">接続中...</p>
            {connectionError && (
              <p className="text-red-600 text-sm mt-2">{connectionError}</p>
            )}

            {/* 新しく作成した部屋でパスワードがある場合は表示 */}
            {search.isNewRoom && search.password && (
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-left">
                <p className="text-sm font-medium text-yellow-900 mb-2">
                  この部屋はパスワード保護されています
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 bg-white border border-yellow-300 rounded font-mono text-lg">
                    {search.password}
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCopyPassword}
                    className="shrink-0"
                  >
                    {copiedPassword ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        コピー済み
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-1" />
                        コピー
                      </>
                    )}
                  </Button>
                </div>
                <p className="text-xs text-yellow-700 mt-2">
                  このパスワードを探偵に共有してください
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  const isHost =
    players.find((p) => p.displayName === displayName)?.isHost || false

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* ヘッダー */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={handleReturnToHome}
            className="mb-4 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            トップに戻る
          </Button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{room.name}</h1>
              <p className="text-sm text-gray-600">
                接続状態:{" "}
                <span className="text-green-600 font-medium">接続中</span>
              </p>
            </div>

            {/* パスワード表示（政治家かつパスワードがある場合） */}
            {search.isNewRoom &&
              search.password &&
              myRole === "politician" && (
                <Card className="bg-yellow-50 border-yellow-200">
                  <CardContent className="pt-4 pb-4">
                    <p className="text-xs font-medium text-yellow-900 mb-2">
                      部屋のパスワード
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="px-3 py-1.5 bg-white border border-yellow-300 rounded font-mono text-sm">
                        {search.password}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleCopyPassword}
                        className="h-8 w-8 p-0"
                      >
                        {copiedPassword ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
          </div>
        </div>

        {/* ゲーム状態に応じて画面を切り替え */}
        {gameState.status === "matching" && (
          <MatchingScreen
            players={players}
            isHost={isHost}
            onStartGame={startMatchingEnd}
          />
        )}

        {gameState.status === "card_selecting" && (
          <CardSelectionScreen
            cards={room.cards}
            isPolitician={myRole === "politician"}
            onSelectCard={selectCard}
          />
        )}

        {(gameState.status === "questioning" ||
          gameState.status === "finished") && (
          <GamePlay
            roomId={id}
            roomName={room.name}
            displayName={displayName}
            cards={room.cards}
            isConnected={isConnected}
            connectionError={connectionError}
            myPlayerId={myPlayerId}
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
          <div className="flex gap-3 mt-4">
            <Button
              variant="outline"
              onClick={handleReturnToHome}
              className="flex-1"
            >
              トップに戻る
            </Button>
            <Button onClick={() => window.location.reload()} className="flex-1">
              リロード
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
