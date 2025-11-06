import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { client } from "../lib/client"
import { Button } from "../components/ui/button"
import { GamePlay } from "../components/game/GamePlay"
import { MatchingScreen } from "../components/game/MatchingScreen"
import { CardSelectionScreen } from "../components/game/CardSelectionScreen"
import { ConnectionScreen } from "../components/room/ConnectionScreen"
import { PasswordDisplay } from "../components/room/PasswordDisplay"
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

  // チャット履歴を取得
  const { data: chatHistory } = useQuery({
    queryKey: ["chat-history", id],
    async queryFn() {
      const res = await client.rooms[":roomId"].chat.$get({
        param: { roomId: id },
      })
      if (!res.ok) {
        throw new Error("Failed to fetch chat history")
      }
      return await res.json()
    },
    // エラー時は空配列を返す（チャット履歴の取得失敗はゲーム進行を妨げない）
    retry: 1,
    placeholderData: { messages: [] },
  })

  // WebSocket接続
  const {
    isConnected,
    connectionError,
    myPlayerId,
    myRole,
    players,
    gameState,
    chatMessages,
    startMatchingEnd,
    selectCard,
    askQuestion,
    answerQuestion,
    guessCard,
    sendChatMessage,
    disconnect,
  } = useGameWebSocket({
    roomId: id,
    displayName: displayName || "プレイヤー",
    initialChatMessages: chatHistory?.messages.map((msg) => ({
      ...msg,
      createdAt: new Date(msg.createdAt),
    })),
    onClose: () => {
      setShowDisconnectDialog(true)
    },
    onMatchingFailed: (reason) => {
      // マッチング失敗時はトップページに戻る
      console.log("Matching failed:", reason)
      disconnect()
      navigate({ to: "/" })
    },
  })

  // displayNameがない場合はトップページにリダイレクト
  useEffect(() => {
    if (!displayName) {
      navigate({ to: "/" })
    }
  }, [displayName, navigate])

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
      <ConnectionScreen
        connectionError={connectionError}
        password={search.password}
        isNewRoom={search.isNewRoom}
      />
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
              <p className="text-sm text-gray-600">
                接続状態:{" "}
                <span className="text-green-600 font-medium">接続中</span>
              </p>
            </div>

            {/* パスワード表示（政治家かつパスワードがある場合） */}
            {search.isNewRoom && search.password && myRole === "politician" && (
              <PasswordDisplay password={search.password} variant="card" />
            )}
          </div>
        </div>

        {/* ゲーム状態に応じて画面を切り替え */}
        {/* AI対戦モードでない場合のみマッチング画面を表示 */}
        {gameState.status === "matching" && !room.isAiGame && (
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
            displayName={displayName}
            cards={room.cards}
            isConnected={isConnected}
            connectionError={connectionError}
            myPlayerId={myPlayerId}
            myRole={myRole}
            players={players}
            gameState={gameState}
            chatMessages={chatMessages}
            selectCard={selectCard}
            askQuestion={askQuestion}
            answerQuestion={answerQuestion}
            guessCard={guessCard}
            sendChatMessage={sendChatMessage}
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
