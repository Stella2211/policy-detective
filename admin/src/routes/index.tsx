import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { BarChart3, DoorOpen, Target, TrendingUp } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { SurveyUrlSettings } from "../components/cards/SurveyUrlSettings"
import { client } from "../lib/client"

export const Route = createFileRoute("/")({ component: Dashboard })

function Dashboard() {
  const queryClient = useQueryClient()

  const { data: stats } = useSuspenseQuery({
    queryKey: ["stats"],
    async queryFn() {
      const res = await client.admin.stats.$get()
      if (!res.ok) throw new Error("Failed to fetch stats")
      return await res.json()
    },
  })

  const { data: surveyUrlSetting } = useSuspenseQuery({
    queryKey: ["settings", "survey_url"],
    async queryFn() {
      const res = await client.settings[":key"].$get({
        param: { key: "survey_url" },
      })
      if (!res.ok) throw new Error("Failed to fetch survey URL setting")
      return await res.json()
    },
  })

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
                総ルーム数
              </CardTitle>
              <DoorOpen className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.rooms.total}</div>
              <p className="text-xs text-gray-500 mt-1">作成されたルーム</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                完了ゲーム数
              </CardTitle>
              <BarChart3 className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.games.total}</div>
              <p className="text-xs text-gray-500 mt-1">終了したゲーム</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                探偵勝利
              </CardTitle>
              <Target className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {stats.games.detectiveWins}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.games.total
                  ? Math.round(
                      (stats.games.detectiveWins / stats.games.total) * 100,
                    )
                  : 0}
                % 勝率
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                政治家勝利
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {stats.games.politicianWins}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.games.total
                  ? Math.round(
                      (stats.games.politicianWins / stats.games.total) * 100,
                    )
                  : 0}
                % 勝率
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          <Card>
            <CardHeader>
              <CardTitle>勝敗統計</CardTitle>
              <CardDescription>探偵役 vs 政治家役の勝利数</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">探偵勝利</span>
                    <span className="text-sm text-gray-500">
                      {stats.games.detectiveWins}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${
                          stats.games.total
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
                      {stats.games.politicianWins}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${
                          stats.games.total
                            ? (stats.games.politicianWins / stats.games.total) *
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
              <CardDescription>ルームの状態別集計</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">アクティブ</span>
                    <span className="text-sm text-gray-500">
                      {stats.rooms.active}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${
                          stats.rooms.total
                            ? (stats.rooms.active / stats.rooms.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">完了</span>
                    <span className="text-sm text-gray-500">
                      {stats.rooms.finished}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${
                          stats.rooms.total
                            ? (stats.rooms.finished / stats.rooms.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* アンケートURL設定 */}
        <div className="mt-8">
          <SurveyUrlSettings
            surveyUrl={surveyUrlSetting.value}
            onUpdate={() => {
              queryClient.invalidateQueries({
                queryKey: ["settings", "survey_url"],
              })
            }}
          />
        </div>
      </div>
    </div>
  )
}
