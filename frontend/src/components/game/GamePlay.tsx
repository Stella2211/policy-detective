import { useState } from "react"
import { useGameWebSocket } from "../../hooks/useGameWebSocket"
import { CardGrid, type CardData } from "./CardGrid"
import { QuestionChat } from "./QuestionChat"
import { PlayerList } from "./PlayerList"
import { ConnectionStatus } from "./ConnectionStatus"
import { Button } from "../ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Badge } from "../ui/badge"
import { Crown, Search } from "lucide-react"

export interface GamePlayProps {
  roomId: string
  roomName: string
  displayName: string
  cards: CardData[]
}

export function GamePlay({
  roomId,
  roomName,
  displayName,
  cards,
}: GamePlayProps) {
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false)

  const {
    isConnected,
    connectionError,
    myPlayerId,
    myRole,
    players,
    gameState,
    selectCard,
    askQuestion,
    answerQuestion,
    guessCard,
  } = useGameWebSocket({
    roomId,
    displayName,
    onClose: () => {
      setShowDisconnectDialog(true)
    },
  })

  const handleCardClick = (cardId: number) => {
    if (!gameState || !myRole) return

    if (myRole === "politician" && gameState.status === "card_selection") {
      // 政治家がカードを選択
      selectCard(cardId)
    } else if (myRole === "detective" && gameState.status === "questioning") {
      // 探偵が推理を実行
      guessCard(cardId)
    }
  }

  const handleReload = () => {
    window.location.reload()
  }

  // ゲームステータスメッセージ
  const getStatusMessage = () => {
    if (!gameState) {
      return "ゲームを待っています..."
    }

    switch (gameState.status) {
      case "waiting":
        return "プレイヤーを待っています..."
      case "card_selection":
        if (myRole === "politician") {
          return "カードを選択してください"
        }
        return "政治家がカードを選択中..."
      case "questioning":
        return "質問フェーズ"
      case "finished":
        if (gameState.result === "detective_win") {
          return "探偵の勝利！"
        }
        return "政治家の勝利！"
      default:
        return ""
    }
  }

  const getStatusBadgeColor = () => {
    if (!gameState) return "bg-gray-500/20 text-gray-400 border-gray-500/50"

    switch (gameState.status) {
      case "waiting":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/50"
      case "card_selection":
        return "bg-blue-500/20 text-blue-400 border-blue-500/50"
      case "questioning":
        return "bg-cyan-500/20 text-cyan-400 border-cyan-500/50"
      case "finished":
        if (gameState.result === "detective_win") {
          return "bg-green-500/20 text-green-400 border-green-500/50"
        }
        return "bg-purple-500/20 text-purple-400 border-purple-500/50"
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/50"
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <div className="h-screen flex flex-col">
        {/* ヘッダー */}
        <div className="flex-shrink-0 border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-[1920px] mx-auto px-4 py-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h1 className="text-white text-2xl font-bold mb-1">
                  {roomName}
                </h1>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className={getStatusBadgeColor()}>
                    {getStatusMessage()}
                  </Badge>
                  {myRole && (
                    <Badge
                      variant="outline"
                      className={
                        myRole === "politician"
                          ? "bg-purple-500/20 text-purple-400 border-purple-500/50"
                          : myRole === "detective"
                            ? "bg-cyan-500/20 text-cyan-400 border-cyan-500/50"
                            : "bg-gray-500/20 text-gray-400 border-gray-500/50"
                      }
                    >
                      {myRole === "politician" && (
                        <Crown className="w-3 h-3 mr-1" />
                      )}
                      {myRole === "detective" && (
                        <Search className="w-3 h-3 mr-1" />
                      )}
                      {myRole === "politician"
                        ? "政治家"
                        : myRole === "detective"
                          ? "探偵"
                          : "観戦者"}
                    </Badge>
                  )}
                </div>
              </div>
              <ConnectionStatus
                isConnected={isConnected}
                error={connectionError}
              />
            </div>
          </div>
        </div>

        {/* メインコンテンツ */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full max-w-[1920px] mx-auto px-4 py-6">
            {/* PC: 左右レイアウト、スマホ: 上下レイアウト */}
            <div className="h-full flex flex-col lg:flex-row gap-6">
              {/* 左側（PC）/ 下側（スマホ）: 質問・回答 */}
              <div className="flex-1 min-h-0 order-2 lg:order-1">
                <div className="h-full flex flex-col gap-4">
                  <div className="flex-1 min-h-0">
                    <QuestionChat
                      questions={gameState?.questions || []}
                      myRole={myRole}
                      myPlayerId={myPlayerId}
                      gameStatus={gameState?.status}
                      questionsCount={gameState?.questionsCount || 0}
                      onAskQuestion={askQuestion}
                      onAnswerQuestion={answerQuestion}
                    />
                  </div>
                  <div className="flex-shrink-0 hidden lg:block">
                    <PlayerList players={players} myPlayerId={myPlayerId} />
                  </div>
                </div>
              </div>

              {/* 右側（PC）/ 上側（スマホ）: カード一覧 */}
              <div className="flex-1 min-h-0 order-1 lg:order-2">
                <div className="h-full overflow-auto">
                  <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700 h-full">
                    <CardHeader>
                      <CardTitle className="text-white text-xl">
                        政策カード
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardGrid
                        cards={cards}
                        selectedCardId={gameState?.selectedCardId}
                        guessedCardId={gameState?.guessedCardId}
                        onCardClick={handleCardClick}
                        isClickable={
                          (myRole === "politician" &&
                            gameState?.status === "card_selection") ||
                          (myRole === "detective" &&
                            gameState?.status === "questioning")
                        }
                        myRole={myRole}
                        gameStatus={gameState?.status}
                      />
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>

            {/* モバイルのみ: プレイヤーリスト */}
            <div className="lg:hidden mt-4">
              <PlayerList players={players} myPlayerId={myPlayerId} />
            </div>
          </div>
        </div>
      </div>

      {/* 切断ダイアログ */}
      <AlertDialog open={showDisconnectDialog}>
        <AlertDialogContent className="bg-slate-800 border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">
              接続が切断されました
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">
              サーバーとの接続が切断されました。ページをリロードして再接続してください。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={handleReload}
              className="bg-cyan-500 hover:bg-cyan-600"
            >
              リロード
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
