import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { CardSelectionScreen } from "../components/game/CardSelectionScreen"
import { GamePlay } from "../components/game/GamePlay"
import { MatchingScreen } from "../components/game/MatchingScreen"
import { ConnectionScreen } from "../components/room/ConnectionScreen"
import { PasswordDisplay } from "../components/room/PasswordDisplay"
import { Button } from "../components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog"
import { IMAGES_BASE_URL } from "../config/constants"
import { useGameWebSocket } from "../hooks/useGameWebSocket"
import { client } from "../lib/client"
import { getDisplayName } from "../lib/displayName"

export const Route = createFileRoute("/rooms/$id")({
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    password?: string
    isNewRoom?: boolean
  } => {
    return {
      password: (search.password as string) || undefined,
      isNewRoom: (search.isNewRoom as boolean) || undefined,
    }
  },
  component: RoomDetailPage,
})

function RoomDetailPage() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const search = Route.useSearch()
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false)
  const [moderationErrorMessage, setModerationErrorMessage] = useState<
    string | null
  >(null)
  const [matchingFailedReason, setMatchingFailedReason] = useState<
    string | null
  >(null)
  // LocalStorageからdisplayNameを取得
  const displayName = getDisplayName()

  const { data: room } = useSuspenseQuery({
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
  const { data: chatHistory } = useSuspenseQuery({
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
  })

  // カード枠画像の設定を取得
  const { data: frameImageSetting } = useSuspenseQuery({
    queryKey: ["settings", "card_frame_image_key"],
    async queryFn() {
      const res = await client.settings[":key"].$get({
        param: { key: "card_frame_image_key" },
      })
      if (!res.ok) {
        return { key: "card_frame_image_key", value: null }
      }
      return await res.json()
    },
    // エラー時はnullを返す（枠画像の取得失敗はゲーム進行を妨げない）
    retry: 1,
  })

  // アンケートURLの設定を取得
  const { data: surveyUrlSetting } = useSuspenseQuery({
    queryKey: ["settings", "survey_url"],
    async queryFn() {
      const res = await client.settings[":key"].$get({
        param: { key: "survey_url" },
      })
      if (!res.ok) {
        return { key: "survey_url", value: null }
      }
      return await res.json()
    },
    // エラー時はnullを返す（アンケートURL取得失敗はゲーム進行を妨げない）
    retry: 1,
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
      // マッチング失敗時はダイアログを表示
      console.log("Matching failed:", reason)
      setMatchingFailedReason(reason)
    },
    onModerationError: (message) => {
      // 検閲エラー時はダイアログを表示
      setModerationErrorMessage(message)
    },
    onRoomConvertedToAi: (addedRole) => {
      // AI対戦モードへの切り替え時にtoastを表示
      const roleName = addedRole === "politician" ? "AI政治家" : "AI探偵"
      toast.info(`${roleName}が参加しました`, {
        description:
          "対戦相手が離脱したため、AIプレイヤーに切り替わりました。",
        duration: 5000,
      })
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

  const handleMatchingFailedDialogClose = () => {
    // ダイアログを閉じてトップページに戻る
    disconnect()
    setMatchingFailedReason(null)
    navigate({ to: "/" })
  }

  // マッチング失敗時は特別な画面を表示
  if (matchingFailedReason !== null) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        {/* マッチング失敗ダイアログ */}
        <Dialog open={true} onOpenChange={handleMatchingFailedDialogClose}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>マッチングに失敗しました</DialogTitle>
              <DialogDescription className="space-y-3">
                <p>{matchingFailedReason}</p>
                <p className="text-sm text-gray-600">
                  マッチング相手が見つからない場合は、AI対戦モードをお試しください。
                  <br />
                  待ち時間なしですぐにゲームを始められます。
                </p>
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-3 mt-4">
              <Button
                variant="outline"
                onClick={handleMatchingFailedDialogClose}
                className="flex-1"
              >
                トップに戻る
              </Button>
            </div>
          </DialogContent>
        </Dialog>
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

  // カード枠画像のURLを生成
  const frameImageUrl = frameImageSetting?.value
    ? `${IMAGES_BASE_URL}/${frameImageSetting.value}`
    : null

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto px-4 py-3">
        {/* ヘッダー */}
        <div className="mb-3">
          <Button
            variant="ghost"
            onClick={handleReturnToHome}
            className="mb-2 text-gray-600 hover:text-gray-900"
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
            frameImageUrl={frameImageUrl}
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
            isAiGame={room.isAiGame}
            frameImageUrl={frameImageUrl}
            surveyUrl={surveyUrlSetting?.value || null}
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

      {/* 検閲エラーダイアログ */}
      <Dialog
        open={moderationErrorMessage !== null}
        onOpenChange={(open) => {
          if (!open) {
            setModerationErrorMessage(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>メッセージを送信できませんでした</DialogTitle>
            <DialogDescription>{moderationErrorMessage}</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end mt-4">
            <Button onClick={() => setModerationErrorMessage(null)}>
              閉じる
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
