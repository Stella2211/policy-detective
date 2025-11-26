import { createFileRoute, Link } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { client } from "../lib/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { Badge } from "../components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table"
import { ArrowLeft, Users, MessageSquare, Layers } from "lucide-react"
import { Button } from "../components/ui/button"
import { getStatusBadgeVariant, getStatusLabel } from "../lib/badge-helpers"
import { PolicyCard } from "../components/cards/PolicyCard"
import { IMAGES_BASE_URL } from "../config/constants"

export const Route = createFileRoute("/rooms/$roomId")({
  component: RoomDetail,
})

function RoomDetail() {
  const { roomId } = Route.useParams()

  const { data: roomDetail, isLoading } = useQuery({
    queryKey: ["admin", "rooms", roomId],
    async queryFn() {
      const res = await client.admin.rooms[":roomId"].$get({
        param: { roomId },
      })
      if (!res.ok) throw new Error("Failed to fetch room detail")
      return await res.json()
    },
  })

  const { data: chatHistory } = useQuery({
    queryKey: ["rooms", roomId, "chat"],
    async queryFn() {
      const res = await client.rooms[":roomId"].chat.$get({
        param: { roomId },
      })
      if (!res.ok) throw new Error("Failed to fetch chat history")
      return await res.json()
    },
  })

  const { data: frameImageSetting } = useQuery({
    queryKey: ["settings", "card_frame_image_key"],
    async queryFn() {
      const res = await client.settings[":key"].$get({
        param: { key: "card_frame_image_key" },
      })
      if (!res.ok) throw new Error("Failed to fetch frame image setting")
      return await res.json()
    },
  })

  const frameImageUrl = frameImageSetting?.value
    ? `${IMAGES_BASE_URL}/${frameImageSetting.value}`
    : null

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="h-8 bg-gray-200 rounded animate-pulse mb-8" />
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-gray-200 rounded animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!roomDetail) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              ルームが見つかりません
            </h2>
            <Link
              to="/rooms"
              search={{
                status: "all",
                isAiGame: "all",
                dateFrom: "",
                dateTo: "",
              }}
            >
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                ルーム一覧に戻る
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* ヘッダー */}
        <div className="mb-8">
          <Link
            to="/rooms"
            search={{
              status: "all",
              isAiGame: "all",
              dateFrom: "",
              dateTo: "",
            }}
          >
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              ルーム一覧に戻る
            </Button>
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {roomDetail.name}
              </h1>
              <p className="text-gray-500 mt-1">
                作成日時:{" "}
                {new Date(roomDetail.createdAt).toLocaleString("ja-JP")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={getStatusBadgeVariant(roomDetail.status)}>
                {getStatusLabel(roomDetail.status)}
              </Badge>
              {roomDetail.isPublic ? (
                <Badge variant="outline">公開</Badge>
              ) : (
                <Badge variant="secondary">非公開</Badge>
              )}
              {roomDetail.isAiGame && <Badge variant="secondary">AI対戦</Badge>}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* ルーム基本情報 */}
          <Card>
            <CardHeader>
              <CardTitle>ルーム情報</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">ルームID</p>
                  <p className="font-mono text-sm">{roomDetail.id}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">最大プレイヤー数</p>
                  <p>{roomDetail.maxPlayers}人</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">ステータス</p>
                  <p>{getStatusLabel(roomDetail.status)}</p>
                </div>
                {roomDetail.result && (
                  <div>
                    <p className="text-sm text-gray-500">結果</p>
                    <Badge
                      variant={
                        roomDetail.result === "detective_win"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {roomDetail.result === "detective_win"
                        ? "探偵勝利"
                        : "政治家勝利"}
                    </Badge>
                  </div>
                )}
                {roomDetail.closedAt && (
                  <div>
                    <p className="text-sm text-gray-500">終了日時</p>
                    <p>
                      {new Date(roomDetail.closedAt).toLocaleString("ja-JP")}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* プレイヤー一覧 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                プレイヤー一覧
              </CardTitle>
              <CardDescription>
                全{roomDetail.players.length}人のプレイヤー
              </CardDescription>
            </CardHeader>
            <CardContent>
              {roomDetail.players.length === 0 ? (
                <p className="text-center py-4 text-gray-500">
                  プレイヤーがいません
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>表示名</TableHead>
                      <TableHead>役職</TableHead>
                      <TableHead>接続状態</TableHead>
                      <TableHead>ホスト</TableHead>
                      <TableHead>接続日時</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roomDetail.players.map((player) => (
                      <TableRow key={player.id}>
                        <TableCell className="font-medium">
                          {player.displayName}
                        </TableCell>
                        <TableCell>
                          {player.role ? (
                            <Badge
                              variant={
                                player.role === "politician"
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {player.role === "politician" ? "政治家" : "探偵"}
                            </Badge>
                          ) : (
                            <span className="text-gray-400">未割当</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {player.isConnected ? (
                            <Badge variant="outline">接続中</Badge>
                          ) : (
                            <Badge variant="secondary">切断</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {player.isHost ? (
                            <Badge variant="outline">ホスト</Badge>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {new Date(player.connectedAt).toLocaleString("ja-JP")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* 使用カード一覧 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5" />
                使用カード
              </CardTitle>
              <CardDescription>
                全{roomDetail.cards.length}枚のカード
              </CardDescription>
            </CardHeader>
            <CardContent>
              {roomDetail.cards.length === 0 ? (
                <p className="text-center py-4 text-gray-500">
                  カードが設定されていません
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {roomDetail.cards.map((card) => {
                    const isCorrectCard =
                      roomDetail.gameState?.selectedCardId === card.id
                    const isGuessedCard =
                      roomDetail.gameState?.guessedCardId === card.id

                    // バッジの設定
                    let badge: {
                      text: string
                      variant: "green" | "red"
                    } | null = null
                    if (isCorrectCard) {
                      badge = { text: "正解", variant: "green" }
                    } else if (isGuessedCard) {
                      badge = { text: "推理", variant: "red" }
                    }

                    // リングカラーの設定
                    let ringColor: "green" | "blue" | "red" | null = null
                    if (isCorrectCard) {
                      ringColor = "green"
                    } else if (isGuessedCard) {
                      ringColor = "red"
                    }

                    return (
                      <div key={card.id}>
                        <PolicyCard
                          title={card.title}
                          description={card.description}
                          imageUrl={card.imageUrl}
                          frameImageUrl={frameImageUrl}
                          badge={badge}
                          ringColor={ringColor}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* ゲーム状態 */}
          {roomDetail.gameState && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  質問と回答
                </CardTitle>
                <CardDescription>
                  {roomDetail.gameState.questionsCount}回の質問
                </CardDescription>
              </CardHeader>
              <CardContent>
                {roomDetail.gameState.questions.length === 0 ? (
                  <p className="text-center py-4 text-gray-500">
                    まだ質問がありません
                  </p>
                ) : (
                  <div className="space-y-4">
                    {roomDetail.gameState.questions.map((question) => (
                      <div
                        key={question.id}
                        className="border rounded-lg p-4 bg-white"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">
                              質問{question.questionNumber}
                            </Badge>
                            <span className="text-sm text-gray-600">
                              {question.askerDisplayName}
                            </span>
                          </div>
                          {question.answer && (
                            <Badge
                              variant={
                                question.answer === "yes" ||
                                question.answer === "probably_yes"
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {question.answer === "yes"
                                ? "はい"
                                : question.answer === "probably_yes"
                                  ? "おそらくはい"
                                  : question.answer === "probably_no"
                                    ? "おそらくいいえ"
                                    : "いいえ"}
                            </Badge>
                          )}
                        </div>
                        <p className="text-gray-900">{question.questionText}</p>
                        {question.answeredAt && (
                          <p className="text-xs text-gray-500 mt-2">
                            回答日時:{" "}
                            {new Date(question.answeredAt).toLocaleString(
                              "ja-JP",
                            )}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* チャットメッセージ */}
          {chatHistory && chatHistory.messages.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  チャット履歴
                </CardTitle>
                <CardDescription>
                  全{chatHistory.messages.length}件のメッセージ
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {chatHistory.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="border-l-4 border-gray-300 pl-4 py-2"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm">
                          {msg.displayName}
                        </span>
                        <Badge
                          variant={
                            msg.role === "politician" ? "default" : "secondary"
                          }
                          className="text-xs"
                        >
                          {msg.role === "politician" ? "政治家" : "探偵"}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {new Date(msg.createdAt).toLocaleString("ja-JP")}
                        </span>
                      </div>
                      <p className="text-gray-900 text-sm">{msg.message}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
