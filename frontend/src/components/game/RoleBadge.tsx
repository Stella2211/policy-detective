import { Crown, Search } from "lucide-react"
import { Badge } from "../ui/badge"
import { getRoleBadgeColor, getRoleDisplayName } from "../../lib/game-status"
import type { PlayerRole } from "../../types/websocket"

export interface RoleBadgeProps {
  role: PlayerRole
}

export function RoleBadge({ role }: RoleBadgeProps) {
  return (
    <Badge variant="outline" className={getRoleBadgeColor(role)}>
      {role === "politician" && <Crown className="w-3 h-3 mr-1" />}
      {role === "detective" && <Search className="w-3 h-3 mr-1" />}
      {getRoleDisplayName(role)}
    </Badge>
  )
}
