import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Eye } from "lucide-react"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table"
import { client } from "../lib/client"

export const Route = createFileRoute("/games")({ component: GamesPage })

function GamesPage() {
  const { data: games, isLoading } = useQuery({
    queryKey: ["admin", "games"],
    async queryFn() {
      const res = await client.admin.games.$get()
      if (!res.ok) throw new Error("Failed to fetch games")
      return await res.json()
    },
  })

  const getStatusBadge = (status: string) => {
    const statusMap: Record<
      string,
      {
        label: string
        variant: "default" | "secondary" | "destructive" | "outline"
      }
    > = {
      waiting: { label: "待機中", variant: "secondary" },
      playing: { label: "プレイ中", variant: "default" },
      finished: { label: "終了", variant: "outline" },
    }
    const config = statusMap[status] || { label: status, variant: "outline" }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const getResultBadge = (result: string | null) => {
    if (!result) return <span className="text-muted-foreground">-</span>
    const resultMap: Record<
      string,
      {
        label: string
        variant: "default" | "secondary" | "destructive" | "outline"
      }
    > = {
      detective_win: { label: "探偵勝利", variant: "default" },
      politician_win: { label: "政治家勝利", variant: "secondary" },
    }
    const config = resultMap[result] || { label: result, variant: "outline" }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  return (
    <div className="container mx-auto py-10">
      <Card>
        <CardHeader>
          <CardTitle>ゲーム一覧</CardTitle>
          <CardDescription>過去のゲーム記録を確認できます</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">読み込み中...</div>
          ) : !games || games.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              ゲームがまだありません
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>部屋名</TableHead>
                  <TableHead>状況</TableHead>
                  <TableHead>人数</TableHead>
                  <TableHead>質問回数</TableHead>
                  <TableHead>結果</TableHead>
                  <TableHead>開始日時</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {games.map((game) => (
                  <TableRow key={game.id}>
                    <TableCell className="font-medium">
                      {game.roomName}
                    </TableCell>
                    <TableCell>{getStatusBadge(game.roomStatus)}</TableCell>
                    <TableCell>{game.playerCount}人</TableCell>
                    <TableCell>{game.questionsCount}回</TableCell>
                    <TableCell>{getResultBadge(game.result)}</TableCell>
                    <TableCell>
                      {new Date(game.startedAt).toLocaleString("ja-JP")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link to="/games/$id" params={{ id: game.id }}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          詳細
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
