import { Users, Crown, Search, Eye } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Badge } from "../ui/badge"
import { cn } from "../../lib/utils"
import type { PlayerInfo } from "../../types/websocket"

export interface PlayerListProps {
  players: PlayerInfo[]
  myPlayerId?: string | null
}

const roleIcons = {
  politician: Crown,
  detective: Search,
  spectator: Eye,
}

const roleLabels = {
  politician: "政治家",
  detective: "探偵",
  spectator: "観戦者",
}

const roleColors = {
  politician: "bg-purple-100 text-purple-700 border-purple-300",
  detective: "bg-blue-100 text-blue-700 border-blue-300",
  spectator: "bg-gray-100 text-gray-700 border-gray-300",
}

export function PlayerList({ players, myPlayerId }: PlayerListProps) {
  // 役割ごとにグループ化
  const politician = players.find((p) => p.role === "politician")
  const detectives = players.filter((p) => p.role === "detective")
  const spectators = players.filter((p) => p.role === "spectator")

  const renderPlayer = (player: PlayerInfo) => {
    const Icon = roleIcons[player.role]
    const isMe = player.id === myPlayerId

    return (
      <div
        key={player.id}
        className={cn(
          "flex items-center gap-3 p-3 rounded-lg bg-gray-50",
          !player.isConnected && "opacity-50",
        )}
      >
        <Icon
          className={cn(
            "w-5 h-5 shrink-0",
            player.role === "politician" && "text-purple-600",
            player.role === "detective" && "text-blue-600",
            player.role === "spectator" && "text-gray-600",
          )}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={cn("text-gray-900 truncate", isMe && "font-bold")}>
              {player.displayName}
            </span>
            {isMe && (
              <Badge
                variant="outline"
                className="bg-blue-100 text-blue-700 border-blue-300 text-xs"
              >
                あなた
              </Badge>
            )}
          </div>
          {!player.isConnected && (
            <span className="text-red-600 text-xs">切断中</span>
          )}
        </div>
      </div>
    )
  }

  return (
    <Card className="bg-white border-gray-200 shadow-md">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" />
          <CardTitle className="text-gray-900 text-xl">プレイヤー</CardTitle>
          <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-300">
            {players.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {politician && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-600">
                政治家
              </span>
            </div>
            {renderPlayer(politician)}
          </div>
        )}

        {detectives.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-600">探偵</span>
            </div>
            {detectives.map(renderPlayer)}
          </div>
        )}

        {spectators.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">観戦者</span>
            </div>
            {spectators.map(renderPlayer)}
          </div>
        )}

        {players.length === 0 && (
          <div className="text-center py-4 text-gray-600">
            プレイヤーがいません
          </div>
        )}
      </CardContent>
    </Card>
  )
}
