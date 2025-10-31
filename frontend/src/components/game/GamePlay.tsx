import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useGameWebSocket } from "../../hooks/useGameWebSocket"
import { CardGrid, type CardData } from "./CardGrid"
import { QuestionChat } from "./QuestionChat"
import { QuestionDialog } from "./QuestionDialog"
import { PlayerList } from "./PlayerList"
import { ConnectionStatus } from "./ConnectionStatus"
import { GameResult } from "./GameResult"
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
import type { QuestionInfo } from "../../types/websocket"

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
  const navigate = useNavigate()
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false)
  const [showGuessDialog, setShowGuessDialog] = useState(false)
  const [showCardSelectDialog, setShowCardSelectDialog] = useState(false)
  const [selectedCardForAction, setSelectedCardForAction] = useState<
    number | null
  >(null)
  const [showGameResult, setShowGameResult] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState<QuestionInfo | null>(null)
  const shownQuestionIds = useRef<Set<string>>(new Set())

  const handleWebSocketClose = useCallback(() => {
    setShowDisconnectDialog(true)
  }, [])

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
    disconnect,
  } = useGameWebSocket({
    roomId,
    displayName,
    onClose: handleWebSocketClose,
  })

  const handleCardClick = (cardId: number) => {
    if (!gameState || !myRole) return

    if (myRole === "politician" && gameState.status === "card_selection") {
      // 政治家がカードを選択（確認ダイアログを表示）
      setSelectedCardForAction(cardId)
      setShowCardSelectDialog(true)
    } else if (myRole === "detective" && gameState.status === "questioning") {
      // 探偵が推理を実行（確認ダイアログを表示）
      setSelectedCardForAction(cardId)
      setShowGuessDialog(true)
    }
  }

  const handleConfirmCardSelect = () => {
    if (selectedCardForAction !== null) {
      selectCard(selectedCardForAction)
      setShowCardSelectDialog(false)
      setSelectedCardForAction(null)
    }
  }

  const handleConfirmGuess = () => {
    if (selectedCardForAction !== null) {
      guessCard(selectedCardForAction)
      setShowGuessDialog(false)
      setSelectedCardForAction(null)
    }
  }

  const handleCancelDialog = () => {
    setShowCardSelectDialog(false)
    setShowGuessDialog(false)
    setSelectedCardForAction(null)
  }

  const handleReload = () => {
    window.location.reload()
  }

  // ゲーム終了時にリザルトを表示
  const handleCloseResult = () => {
    setShowGameResult(false)
  }

  // ルーム一覧に戻る
  const handleReturnToRoomList = useCallback(() => {
    // WebSocket接続を明示的にクローズ
    disconnect()
    navigate({ to: "/rooms" })
  }, [disconnect, navigate])

  // 質問ダイアログを閉じる
  const handleCloseQuestionDialog = useCallback(() => {
    setCurrentQuestion(null)
  }, [])

  // ゲームステータスが finished になったらリザルトを表示
  useEffect(() => {
    if (gameState?.status === "finished" && !showGameResult) {
      setShowGameResult(true)
    }
  }, [gameState?.status, showGameResult])

  // 政治家の場合、新しい未回答の質問が来たらダイアログに表示
  useEffect(() => {
    if (myRole === "politician" && gameState?.questions) {
      // まだ表示していない未回答の質問を探す
      const newUnansweredQuestion = gameState.questions.find(
        (q) => !q.answer && !shownQuestionIds.current.has(q.id)
      )

      if (newUnansweredQuestion) {
        setCurrentQuestion(newUnansweredQuestion)
        shownQuestionIds.current.add(newUnansweredQuestion.id)
      } else if (currentQuestion?.answer) {
        // 現在表示中の質問に回答済みの場合、次の未回答質問を探す
        const nextUnansweredQuestion = gameState.questions.find((q) => !q.answer)
        if (nextUnansweredQuestion && !shownQuestionIds.current.has(nextUnansweredQuestion.id)) {
          setCurrentQuestion(nextUnansweredQuestion)
          shownQuestionIds.current.add(nextUnansweredQuestion.id)
        } else if (!nextUnansweredQuestion) {
          setCurrentQuestion(null)
        }
      }
    }
  }, [myRole, gameState?.questions, currentQuestion])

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

      {/* カード選択確認ダイアログ（政治家用） */}
      <AlertDialog open={showCardSelectDialog}>
        <AlertDialogContent className="bg-slate-800 border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">
              カードを選択しますか？
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">
              {selectedCardForAction !== null && (
                <>
                  <span className="font-semibold text-white">
                    {cards.find((c) => c.id === selectedCardForAction)?.title}
                  </span>
                  を選択します。選択後は変更できません。
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={handleCancelDialog}
              className="border-slate-600 text-gray-300 hover:bg-slate-700"
            >
              キャンセル
            </Button>
            <AlertDialogAction
              onClick={handleConfirmCardSelect}
              className="bg-purple-500 hover:bg-purple-600"
            >
              選択する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 推理確認ダイアログ（探偵用） */}
      <AlertDialog open={showGuessDialog}>
        <AlertDialogContent className="bg-slate-800 border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">
              このカードで推理しますか？
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">
              {selectedCardForAction !== null && (
                <>
                  <span className="font-semibold text-white">
                    {cards.find((c) => c.id === selectedCardForAction)?.title}
                  </span>
                  を選択して推理を実行します。この選択でゲームが終了します。
                  <br />
                  <span className="text-cyan-400 mt-2 inline-block">
                    現在の質問数: {gameState?.questionsCount || 0} / 3
                  </span>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={handleCancelDialog}
              className="border-slate-600 text-gray-300 hover:bg-slate-700"
            >
              キャンセル
            </Button>
            <AlertDialogAction
              onClick={handleConfirmGuess}
              className="bg-cyan-500 hover:bg-cyan-600"
            >
              推理する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ゲーム結果表示 */}
      {showGameResult &&
        gameState?.status === "finished" &&
        gameState.result && (
          <GameResult
            result={gameState.result}
            selectedCard={cards.find((c) => c.id === gameState.selectedCardId)}
            guessedCard={cards.find((c) => c.id === gameState.guessedCardId)}
            questions={gameState.questions}
            onClose={handleCloseResult}
            onReturnToRoomList={handleReturnToRoomList}
          />
        )}

      {/* 質問ダイアログ（政治家用） */}
      {myRole === "politician" && (
        <QuestionDialog
          question={currentQuestion}
          onAnswer={answerQuestion}
          onClose={handleCloseQuestionDialog}
        />
      )}
    </div>
  )
}
