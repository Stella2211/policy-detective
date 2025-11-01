import { Trophy, AlertCircle, CheckCircle2, XCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import type { QuestionInfo } from "../../types/websocket"
import type { CardData } from "./CardGrid"

export interface GameResultProps {
  result: "detective_win" | "politician_win"
  selectedCard: CardData | undefined
  guessedCard: CardData | undefined
  questions: QuestionInfo[]
  onClose?: () => void
  onReturnToRoomList?: () => void
}

const answerLabels = {
  yes: "はい",
  probably_yes: "多分そう",
  probably_no: "多分違う",
  no: "いいえ",
}

const answerColors = {
  yes: "bg-green-100 text-green-700 border-green-300",
  probably_yes: "bg-blue-100 text-blue-700 border-blue-300",
  probably_no: "bg-orange-100 text-orange-700 border-orange-300",
  no: "bg-red-100 text-red-700 border-red-300",
}

export function GameResult({
  result,
  selectedCard,
  guessedCard,
  questions,
  onClose,
  onReturnToRoomList,
}: GameResultProps) {
  const isCorrect = selectedCard?.id === guessedCard?.id

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <Card className="bg-white border-gray-200 max-w-2xl w-full max-h-[90vh] overflow-auto">
        <CardHeader>
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy
              className={
                result === "detective_win"
                  ? "w-12 h-12 text-blue-600"
                  : "w-12 h-12 text-purple-600"
              }
            />
            <CardTitle
              className={
                result === "detective_win"
                  ? "text-3xl text-blue-600"
                  : "text-3xl text-purple-600"
              }
            >
              {result === "detective_win" ? "探偵の勝利！" : "政治家の勝利！"}
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* カード結果 */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* 選択されたカード（政治家が選んだカード） */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <h3 className="text-gray-900 font-semibold">正解のカード</h3>
              </div>
              {selectedCard ? (
                <Card className="bg-white border-green-600">
                  {selectedCard.imageUrl && (
                    <div className="aspect-video w-full overflow-hidden rounded-t-lg bg-gray-100">
                      <img
                        src={selectedCard.imageUrl}
                        alt={selectedCard.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <CardTitle className="text-gray-900 text-lg">
                      {selectedCard.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 text-sm">
                      {selectedCard.description}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="text-gray-600">カード情報がありません</div>
              )}
            </div>

            {/* 推理されたカード（探偵が選んだカード） */}
            {guessedCard && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-blue-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <h3 className="text-gray-900 font-semibold">
                    推理したカード
                  </h3>
                </div>
                <Card
                  className={
                    isCorrect
                      ? "bg-white border-blue-600"
                      : "bg-white border-red-600"
                  }
                >
                  {guessedCard.imageUrl && (
                    <div className="aspect-video w-full overflow-hidden rounded-t-lg bg-gray-100">
                      <img
                        src={guessedCard.imageUrl}
                        alt={guessedCard.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <CardTitle className="text-gray-900 text-lg">
                      {guessedCard.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 text-sm">
                      {guessedCard.description}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>

          {/* 質問・回答の履歴 */}
          {questions.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle className="w-5 h-5 text-blue-600" />
                <h3 className="text-gray-900 font-semibold">
                  質問・回答の履歴
                </h3>
              </div>
              <div className="space-y-3">
                {questions.map((q) => (
                  <Card key={q.id} className="bg-gray-50 border-gray-200">
                    <CardContent className="pt-4">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge className="bg-blue-100 text-blue-700 border-blue-300">
                                質問 {q.questionNumber}
                              </Badge>
                              <span className="text-gray-500 text-xs">
                                {q.askerDisplayName}
                              </span>
                            </div>
                            <p className="text-gray-900">{q.questionText}</p>
                          </div>
                        </div>
                        {q.answer && (
                          <div className="pl-4 border-l-2 border-gray-300">
                            <Badge
                              variant="outline"
                              className={answerColors[q.answer]}
                            >
                              {answerLabels[q.answer]}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* アクションボタン */}
          <div className="flex justify-center gap-4 pt-4">
            {onReturnToRoomList && (
              <Button
                onClick={onReturnToRoomList}
                className="bg-blue-600 hover:bg-blue-700 px-8"
                aria-label="ルーム一覧ページに戻る"
              >
                ルーム一覧に戻る
              </Button>
            )}
            {onClose && (
              <Button
                onClick={onClose}
                variant="outline"
                className="border-gray-300 text-gray-700 hover:bg-gray-100 hover:text-gray-900 px-8"
                aria-label="ゲーム結果ダイアログを閉じる"
              >
                閉じる
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
