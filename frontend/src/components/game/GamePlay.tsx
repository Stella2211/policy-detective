import { useCallback, useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { CardGrid, type CardData } from "./CardGrid"
import { QuestionChat } from "./QuestionChat"
import { GameChat, type ChatMessageInfo } from "./GameChat"
import { QuestionDialog } from "./QuestionDialog"
import { PlayerList } from "./PlayerList"
import { GameResult } from "./GameResult"
import { GameHeader } from "./GameHeader"
import { CardSelectionDialog } from "./CardSelectionDialog"
import { GuessDialog } from "./GuessDialog"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { useGameDialogs } from "../../hooks/useGameDialogs"
import { usePoliticianQuestion } from "../../hooks/usePoliticianQuestion"
import type { PlayerInfo, GameState, PlayerRole } from "../../types/websocket"

export interface GamePlayProps {
  roomId: string
  displayName: string
  cards: CardData[]
  // WebSocket状態とアクションを親から受け取る
  isConnected: boolean
  connectionError: string | null
  myPlayerId: string | null
  myRole: PlayerRole | null
  players: PlayerInfo[]
  gameState: GameState | null
  chatMessages: ChatMessageInfo[]
  selectCard: (cardId: number) => void
  askQuestion: (questionText: string) => void
  answerQuestion: (
    questionId: string,
    answer: "yes" | "probably_yes" | "probably_no" | "no",
  ) => void
  guessCard: (cardId: number) => void
  sendChatMessage: (message: string) => void
  disconnect: () => void
  isAiGame: boolean
  frameImageUrl?: string | null
}

export function GamePlay({
  roomId: _roomId,
  displayName: _displayName,
  cards,
  isConnected,
  connectionError,
  myPlayerId,
  myRole,
  players,
  gameState,
  chatMessages,
  selectCard,
  askQuestion,
  answerQuestion,
  guessCard,
  sendChatMessage,
  disconnect,
  isAiGame,
  frameImageUrl,
}: GamePlayProps) {
  const navigate = useNavigate()

  // フラグ管理（探偵用ローカル状態）
  const [flaggedCardIds, setFlaggedCardIds] = useState<Set<number>>(new Set())

  // ダイアログ管理
  const {
    showCardSelectDialog,
    selectedCardForAction,
    handleCardSelectOpen,
    handleCardSelectConfirm,
    handleCardSelectCancel,
    showGuessDialog,
    handleGuessOpen,
    handleGuessConfirm,
    handleGuessCancel,
    showGameResult,
    handleCloseResult,
  } = useGameDialogs(gameState)

  // 政治家用の質問表示
  const { currentQuestion } = usePoliticianQuestion(myRole, gameState)

  // カードクリックハンドラー
  const handleCardClick = useCallback(
    (cardId: number) => {
      if (!gameState || !myRole) return

      if (myRole === "politician" && gameState.status === "card_selecting") {
        handleCardSelectOpen(cardId)
      } else if (myRole === "detective" && gameState.status === "questioning") {
        handleGuessOpen(cardId)
      }
    },
    [gameState, myRole, handleCardSelectOpen, handleGuessOpen],
  )

  // ホームに戻る
  const handleReturnToRoomList = useCallback(() => {
    disconnect()
    navigate({ to: "/" })
  }, [disconnect, navigate])

  // フラグトグルハンドラー
  const handleToggleFlag = useCallback((cardId: number) => {
    setFlaggedCardIds((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(cardId)) {
        newSet.delete(cardId)
      } else {
        newSet.add(cardId)
      }
      return newSet
    })
  }, [])

  // 質問ダイアログを閉じる（政治家用）
  const handleCloseQuestionDialog = useCallback(() => {
    // 質問ダイアログは自動的に閉じるため、特に何もしない
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
      <div className="h-screen flex flex-col">
        {/* ヘッダー */}
        <GameHeader
          isConnected={isConnected}
          connectionError={connectionError}
          gameState={gameState}
          myRole={myRole}
        />

        {/* メインコンテンツ */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full mx-auto px-4 py-6">
            {/* PC: 左右レイアウト、スマホ: 上下レイアウト */}
            <div className="h-full flex flex-col lg:flex-row gap-6">
              {/* 左側（PC）/ 下側（スマホ）: 質問・回答とチャット */}
              <div className="flex-1 min-h-0 order-2 lg:order-1">
                <div className="h-full flex flex-col gap-4">
                  {/* 質問とチャットを横並び（AIモードの場合は質問のみを全幅表示） */}
                  <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-4">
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
                    {!isAiGame && (
                      <div className="flex-1 min-h-0">
                        <GameChat
                          messages={chatMessages}
                          myPlayerId={myPlayerId}
                          gameStatus={gameState?.status}
                          onSendMessage={sendChatMessage}
                        />
                      </div>
                    )}
                  </div>
                  {!isAiGame && (
                    <div className="flex-shrink-0 hidden lg:block">
                      <PlayerList players={players} myPlayerId={myPlayerId} />
                    </div>
                  )}
                </div>
              </div>

              {/* 右側（PC）/ 上側（スマホ）: カード一覧 */}
              <div className="flex-1 min-h-0 order-1 lg:order-2">
                <Card className="bg-white border-gray-200 shadow-md h-full flex flex-col">
                  <CardHeader className="flex-shrink-0">
                    <CardTitle className="text-gray-900 text-xl">
                      政策カード
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 overflow-y-auto min-h-0">
                    <CardGrid
                      cards={cards}
                      selectedCardId={gameState?.selectedCardId}
                      guessedCardId={gameState?.guessedCardId}
                      onCardClick={handleCardClick}
                      isClickable={
                        (myRole === "politician" &&
                          gameState?.status === "card_selecting") ||
                        (myRole === "detective" &&
                          gameState?.status === "questioning")
                      }
                      myRole={myRole}
                      gameStatus={gameState?.status}
                      flaggedCardIds={flaggedCardIds}
                      onToggleFlag={handleToggleFlag}
                      frameImageUrl={frameImageUrl}
                    />
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* モバイルのみ: プレイヤーリスト（AIモードでは非表示） */}
            {!isAiGame && (
              <div className="lg:hidden mt-4">
                <PlayerList players={players} myPlayerId={myPlayerId} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* カード選択確認ダイアログ（政治家用） */}
      <CardSelectionDialog
        open={showCardSelectDialog}
        selectedCardId={selectedCardForAction}
        cards={cards}
        onConfirm={() => handleCardSelectConfirm(selectCard)}
        onCancel={handleCardSelectCancel}
      />

      {/* 推理確認ダイアログ（探偵用） */}
      <GuessDialog
        open={showGuessDialog}
        selectedCardId={selectedCardForAction}
        cards={cards}
        questionsCount={gameState?.questionsCount || 0}
        onConfirm={() => handleGuessConfirm(guessCard)}
        onCancel={handleGuessCancel}
      />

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
            frameImageUrl={frameImageUrl}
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
