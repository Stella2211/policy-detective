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
  politician: "bg-purple-500/20 text-purple-400 border-purple-500/50",
  detective: "bg-cyan-500/20 text-cyan-400 border-cyan-500/50",
  spectator: "bg-gray-500/20 text-gray-400 border-gray-500/50",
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
          "flex items-center gap-3 p-3 rounded-lg bg-slate-900/50",
          !player.isConnected && "opacity-50",
        )}
      >
        <Icon
          className={cn(
            "w-5 h-5 shrink-0",
            player.role === "politician" && "text-purple-400",
            player.role === "detective" && "text-cyan-400",
            player.role === "spectator" && "text-gray-400",
          )}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={cn("text-white truncate", isMe && "font-bold")}>
              {player.displayName}
            </span>
            {isMe && (
              <Badge
                variant="outline"
                className="bg-cyan-500/20 text-cyan-400 border-cyan-500/50 text-xs"
              >
                あなた
              </Badge>
            )}
          </div>
          {!player.isConnected && (
            <span className="text-red-400 text-xs">切断中</span>
          )}
        </div>
      </div>
    )
  }

  return (
    <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-cyan-400" />
          <CardTitle className="text-white text-xl">プレイヤー</CardTitle>
          <Badge variant="outline" className="bg-slate-700 text-gray-300">
            {players.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {politician && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-medium text-purple-400">
                政治家
              </span>
            </div>
            {renderPlayer(politician)}
          </div>
        )}

        {detectives.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-medium text-cyan-400">探偵</span>
            </div>
            {detectives.map(renderPlayer)}
          </div>
        )}

        {spectators.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-medium text-gray-400">観戦者</span>
            </div>
            {spectators.map(renderPlayer)}
          </div>
        )}

        {players.length === 0 && (
          <div className="text-center py-4 text-gray-400">
            プレイヤーがいません
          </div>
        )}
      </CardContent>
    </Card>
  )
}
