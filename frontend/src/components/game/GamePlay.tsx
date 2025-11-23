import { useNavigate } from "@tanstack/react-router"
import { useCallback } from "react"
import { useCardFlags } from "../../hooks/useCardFlags"
import { useGameDialogs } from "../../hooks/useGameDialogs"
import { usePoliticianQuestion } from "../../hooks/usePoliticianQuestion"
import type { GameState, PlayerInfo, PlayerRole } from "../../types/websocket"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { type CardData, CardGrid } from "./CardGrid"
import { CardSelectionDialog } from "./CardSelectionDialog"
import { type ChatMessageInfo, GameChat } from "./GameChat"
import { GameHeader } from "./GameHeader"
import { GameResult } from "./GameResult"
import { GuessDialog } from "./GuessDialog"
import { PlayerList } from "./PlayerList"
import { QuestionChat } from "./QuestionChat"
import { QuestionDialog } from "./QuestionDialog"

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
  surveyUrl?: string | null
}

export function GamePlay({
  roomId,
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
  surveyUrl,
}: GamePlayProps) {
  const navigate = useNavigate()

  // フラグ管理（探偵用ローカル状態、localStorage永続化対応）
  const { flaggedCardIds, toggleFlag } = useCardFlags(roomId)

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

  // 質問ダイアログを閉じる（政治家用）
  const handleCloseQuestionDialog = useCallback(() => {
    // 質問ダイアログは自動的に閉じるため、特に何もしない
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
      <div className="lg:h-screen flex flex-col">
        {/* ヘッダー */}
        <GameHeader
          isConnected={isConnected}
          connectionError={connectionError}
          gameState={gameState}
          myRole={myRole}
        />

        {/* メインコンテンツ */}
        <div className="flex-1 lg:overflow-hidden">
          <div className="lg:h-full mx-auto px-4 py-6">
            {/* PC: 左右レイアウト、スマホ: 上下レイアウト */}
            <div className="lg:h-full flex flex-col lg:flex-row gap-6">
              {/* 右側（PC）/ 上側（スマホ）: カード一覧 */}
              <div className="flex-1 lg:min-h-0 order-1 lg:order-2">
                <Card className="bg-white border-gray-200 shadow-md lg:h-full flex flex-col min-h-[350px] max-h-[500px] lg:min-h-0 lg:max-h-none">
                  <CardHeader className="shrink-0">
                    <CardTitle className="text-gray-900 text-xl">
                      政策カード
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 overflow-y-auto lg:overflow-y-auto overflow-x-hidden min-h-0">
                    {/* スマホ: 横スクロール */}
                    <div className="lg:hidden">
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
                        onToggleFlag={toggleFlag}
                        frameImageUrl={frameImageUrl}
                        layout="horizontal-scroll"
                      />
                    </div>
                    {/* PC: グリッド */}
                    <div className="hidden lg:block">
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
                        onToggleFlag={toggleFlag}
                        frameImageUrl={frameImageUrl}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* 左側（PC）/ 下側（スマホ）: 質問・回答とチャット */}
              <div className="flex-1 lg:min-h-0 order-2 lg:order-1">
                <div className="lg:h-full flex flex-col gap-4">
                  {/* 質問とチャットを横並び（AIモードの場合は質問のみを全幅表示） */}
                  <div className="flex-1 lg:min-h-0 flex flex-col md:flex-row gap-4">
                    <div className="flex-1 h-[500px] md:h-auto md:min-h-0">
                      <QuestionChat
                        roomId={roomId}
                        questions={gameState?.questions || []}
                        myRole={myRole}
                        myPlayerId={myPlayerId}
                        gameStatus={gameState?.status}
                        questionsCount={gameState?.questionsCount || 0}
                        isAiGame={isAiGame}
                        onAskQuestion={askQuestion}
                        onAnswerQuestion={answerQuestion}
                      />
                    </div>
                    {!isAiGame && (
                      <div className="flex-1 h-[500px] md:h-auto md:min-h-0">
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
                    <div className="shrink-0 hidden lg:block">
                      <PlayerList players={players} myPlayerId={myPlayerId} />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* モバイルのみ: プレイヤーリスト（AIモードでは非表示） - 画面の一番下に配置 */}
            {!isAiGame && (
              <div className="lg:hidden mt-6 mb-4">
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
            surveyUrl={surveyUrl}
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
