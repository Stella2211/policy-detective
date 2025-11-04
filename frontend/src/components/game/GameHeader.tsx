import { Badge } from "../ui/badge"
import { ConnectionStatus } from "./ConnectionStatus"
import { RoleBadge } from "./RoleBadge"
import { getStatusMessage, getStatusBadgeColor } from "../../lib/game-status"
import type { GameState, PlayerRole } from "../../types/websocket"

export interface GameHeaderProps {
  roomName: string
  isConnected: boolean
  connectionError: string | null
  gameState: GameState | null
  myRole: PlayerRole | null
}

export function GameHeader({
  roomName,
  isConnected,
  connectionError,
  gameState,
  myRole,
}: GameHeaderProps) {
  return (
    <div className="flex-shrink-0 border-b border-gray-200 bg-white/90 backdrop-blur-sm">
      <div className="max-w-[1920px] mx-auto px-4 py-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-gray-900 text-2xl font-bold mb-1">
              {roomName}
            </h1>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="outline"
                className={getStatusBadgeColor(gameState)}
              >
                {getStatusMessage(gameState, myRole)}
              </Badge>
              {myRole && <RoleBadge role={myRole} />}
            </div>
          </div>
          <ConnectionStatus isConnected={isConnected} error={connectionError} />
        </div>
      </div>
    </div>
  )
}
