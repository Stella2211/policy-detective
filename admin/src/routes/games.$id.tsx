import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { client } from "../lib/client"
import {
  getStatusBadge,
  getResultBadge,
  getAnswerBadge,
} from "../lib/badge-helpers"

export const Route = createFileRoute("/games/$id")({
  component: GameDetailPage,
})

function GameDetailPage() {
  const { id } = Route.useParams()

  const { data: game, isLoading } = useQuery({
    queryKey: ["admin", "games", id],
    async queryFn() {
      const res = await client.admin.games[":id"].$get({
        param: { id },
      })
      if (!res.ok) throw new Error("Failed to fetch game detail")
      return await res.json()
    },
  })

  if (isLoading) {
    return (
      <div className="container mx-auto py-10">
        <div className="text-center py-8">読み込み中...</div>
      </div>
    )
  }

  if (!game) {
    return (
      <div className="container mx-auto py-10">
        <div className="text-center py-8">ゲームが見つかりません</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-10 space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/games">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            戻る
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">ゲーム詳細</h1>
      </div>

      {/* ゲーム情報 */}
      <Card>
        <CardHeader>
          <CardTitle>基本情報</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-medium text-muted-foreground">
                部屋名
              </div>
              <div className="text-lg font-semibold">{game.roomName}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground">
                状況
              </div>
              <div className="text-lg">{getStatusBadge(game.roomStatus)}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground">
                人数
              </div>
              <div className="text-lg">{game.playerCount}人</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground">
                質問回数
              </div>
              <div className="text-lg">{game.questionsCount}回</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground">
                結果
              </div>
              <div className="text-lg">{getResultBadge(game.result)}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground">
                開始日時
              </div>
              <div className="text-lg">
                {new Date(game.startedAt).toLocaleString("ja-JP")}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* カード一覧 */}
      <Card>
        <CardHeader>
          <CardTitle>使用カード一覧</CardTitle>
          <CardDescription>
            このゲームで使用された{game.cards.length}枚のカード
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {game.cards.map((card) => (
              <Card
                key={card.id}
                className={
                  card.id === game.selectedCardId
                    ? "border-2 border-primary"
                    : ""
                }
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-base">{card.title}</CardTitle>
                    {card.id === game.selectedCardId && (
                      <Badge variant="default">選択</Badge>
                    )}
                    {card.id === game.guessedCardId && (
                      <Badge variant="secondary">推理</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {card.imageUrl && (
                    <img
                      src={card.imageUrl}
                      alt={card.title}
                      className="w-full h-32 object-cover rounded-md mb-2"
                    />
                  )}
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {card.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 質問・回答履歴 */}
      <Card>
        <CardHeader>
          <CardTitle>質問・回答履歴</CardTitle>
          <CardDescription>
            {game.questions.length}件の質問と回答
          </CardDescription>
        </CardHeader>
        <CardContent>
          {game.questions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              まだ質問がありません
            </div>
          ) : (
            <div className="space-y-4">
              {game.questions.map((question) => (
                <Card key={question.id}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-base">
                        質問 {question.questionNumber}
                      </CardTitle>
                      {getAnswerBadge(question.answer)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">
                          質問内容
                        </div>
                        <div className="text-base">{question.questionText}</div>
                      </div>
                      {question.answeredAt && (
                        <div className="text-sm text-muted-foreground">
                          回答日時:{" "}
                          {new Date(question.answeredAt).toLocaleString(
                            "ja-JP",
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
