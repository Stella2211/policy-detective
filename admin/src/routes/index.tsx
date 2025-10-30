import { createFileRoute } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { client } from "../lib/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { BarChart3, CreditCard, GamepadIcon, TrendingUp } from "lucide-react"

export const Route = createFileRoute("/")({ component: Dashboard })

function Dashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["stats"],
    async queryFn() {
      const res = await client.admin.stats.$get()
      if (!res.ok) throw new Error("Failed to fetch stats")
      return await res.json()
    },
  })

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">ダッシュボード</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <div className="h-8 bg-gray-200 rounded animate-pulse" />
                </CardHeader>
                <CardContent>
                  <div className="h-12 bg-gray-200 rounded animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          ダッシュボード
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                総カード数
              </CardTitle>
              <CreditCard className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.cards.total ?? 0}</div>
              <p className="text-xs text-gray-500 mt-1">
                アクティブ: {stats?.cards.active ?? 0}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                総ゲーム数
              </CardTitle>
              <GamepadIcon className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.games.total ?? 0}</div>
              <p className="text-xs text-gray-500 mt-1">
                完了したゲーム
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                探偵勝利率
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats?.games.total
                  ? Math.round(
                      (stats.games.detectiveWins / stats.games.total) * 100
                    )
                  : 0}
                %
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {stats?.games.detectiveWins ?? 0} / {stats?.games.total ?? 0} 勝利
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                平均質問回数
              </CardTitle>
              <BarChart3 className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats?.games.avgQuestions ?? 0}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                質問/ゲーム
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          <Card>
            <CardHeader>
              <CardTitle>勝敗統計</CardTitle>
              <CardDescription>
                探偵役 vs 政治家役の勝利数
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">探偵勝利</span>
                    <span className="text-sm text-gray-500">
                      {stats?.games.detectiveWins ?? 0}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${
                          stats?.games.total
                            ? (stats.games.detectiveWins / stats.games.total) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">政治家勝利</span>
                    <span className="text-sm text-gray-500">
                      {stats?.games.politicianWins ?? 0}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${
                          stats?.games.total
                            ? (stats.games.politicianWins /
                                stats.games.total) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>ルーム統計</CardTitle>
              <CardDescription>
                現在のルーム状況
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">総ルーム数</span>
                  <span className="text-2xl font-bold">
                    {stats?.rooms.total ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">アクティブなルーム</span>
                  <span className="text-2xl font-bold text-green-600">
                    {stats?.rooms.active ?? 0}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
