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
          "bg-red-100 text-red-700 border-red-300",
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
          ? "bg-green-100 text-green-700 border-green-300"
          : "bg-gray-100 text-gray-700 border-gray-300",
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
