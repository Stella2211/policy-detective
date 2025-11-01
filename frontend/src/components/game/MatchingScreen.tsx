import { Users, UserCheck, Play } from "lucide-react"
import { Button } from "../ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card"
import type { PlayerInfo } from "../../types/websocket"

interface MatchingScreenProps {
  players: PlayerInfo[]
  isHost: boolean
  onStartGame: () => void
}

export function MatchingScreen({
  players,
  isHost,
  onStartGame,
}: MatchingScreenProps) {
  const politician = players.find((p) => p.role === "politician")
  const detectives = players.filter((p) => p.role === "detective")
  const spectators = players.filter((p) => p.role === "spectator")

  const canStartGame = detectives.length > 0

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-6 h-6" />
            マッチング中
          </CardTitle>
          <CardDescription>
            {isHost
              ? "探偵役が参加するのを待っています。1人以上参加したらゲームを開始できます。"
              : "ホスト（政治家）がゲームを開始するのを待っています。"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* 政治家 */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">
                政治家（ホスト）
              </h3>
              {politician ? (
                <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                  <UserCheck className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">{politician.displayName}</span>
                  {politician.isHost && (
                    <span className="ml-auto text-xs bg-blue-600 text-white px-2 py-1 rounded">
                      ホスト
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">待機中...</p>
              )}
            </div>

            {/* 探偵 */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">
                探偵役（{detectives.length}/3）
              </h3>
              {detectives.length > 0 ? (
                <div className="space-y-2">
                  {detectives.map((detective) => (
                    <div
                      key={detective.id}
                      className="flex items-center gap-2 p-3 bg-green-50 rounded-lg"
                    >
                      <UserCheck className="w-5 h-5 text-green-600" />
                      <span className="font-medium">
                        {detective.displayName}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">
                  探偵役の参加を待っています...
                </p>
              )}
            </div>

            {/* 観戦者 */}
            {spectators.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">
                  観戦者（{spectators.length}）
                </h3>
                <div className="space-y-2">
                  {spectators.map((spectator) => (
                    <div
                      key={spectator.id}
                      className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg"
                    >
                      <Users className="w-5 h-5 text-gray-600" />
                      <span className="font-medium">
                        {spectator.displayName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ゲーム開始ボタン（ホストのみ表示） */}
          {isHost && (
            <div className="mt-6 pt-6 border-t">
              <Button
                onClick={onStartGame}
                disabled={!canStartGame}
                size="lg"
                className="w-full gap-2"
              >
                <Play className="w-5 h-5" />
                {canStartGame
                  ? "マッチングを終了してゲーム開始"
                  : "探偵役が1人以上必要です"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ゲームの流れ</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm text-gray-700">
            <li>1. マッチング終了後、政治家が11枚のカードから1枚を選択</li>
            <li>2. 探偵役が最大3回まで質問できます</li>
            <li>3. 政治家は4段階（はい/多分そう/多分違う/いいえ）で回答</li>
            <li>4. 探偵役がカードを推理して正解すれば探偵の勝ち！</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
