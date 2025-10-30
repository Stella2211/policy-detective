import { Wifi, WifiOff, AlertCircle } from "lucide-react"
import { cn } from "../../lib/utils"
import { Badge } from "../ui/badge"

export interface ConnectionStatusProps {
  isConnected: boolean
  error?: string | null
  className?: string
}

export function ConnectionStatus({
  isConnected,
  error,
  className,
}: ConnectionStatusProps) {
  if (error) {
    return (
      <Badge
        variant="outline"
        className={cn(
          "bg-red-500/20 text-red-400 border-red-500/50",
          className,
        )}
      >
        <AlertCircle className="w-3 h-3 mr-1" />
        エラー: {error}
      </Badge>
    )
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        isConnected
          ? "bg-green-500/20 text-green-400 border-green-500/50"
          : "bg-gray-500/20 text-gray-400 border-gray-500/50",
        className,
      )}
    >
      {isConnected ? (
        <>
          <Wifi className="w-3 h-3 mr-1" />
          接続中
        </>
      ) : (
        <>
          <WifiOff className="w-3 h-3 mr-1" />
          切断中
        </>
      )}
    </Badge>
  )
}
