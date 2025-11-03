import { useEffect, useState, useCallback } from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { Loader2, Users } from "lucide-react"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"

export const Route = createFileRoute("/waiting")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { displayName: string; userId: string } => {
    return {
      displayName: (search.displayName as string) || "",
      userId: (search.userId as string) || "",
    }
  },
  component: WaitingPage,
})

function WaitingPage() {
  const navigate = useNavigate()
  const { displayName, userId } = Route.useSearch()
  const [position, setPosition] = useState<number | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRoomAvailable = useCallback(
    (data: { roomId: string; roomName: string }) => {
      // 部屋が利用可能になったら、その部屋に遷移
      navigate({
        to: "/rooms/$id",
        params: { id: data.roomId },
      })
    },
    [navigate],
  )

  useEffect(() => {
    if (!displayName || !userId) {
      navigate({ to: "/" })
      return
    }

    // WebSocket接続
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
    const wsUrl = `${protocol}//${window.location.hostname}:8787/ws/matchmaking/queue?userId=${userId}&displayName=${encodeURIComponent(displayName)}`

    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      setIsConnected(true)
    }

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data)

        if (message.type === "waiting") {
          setPosition(message.position)
        } else if (message.type === "room_available") {
          handleRoomAvailable(message)
        } else if (message.type === "error") {
          setError(message.message)
        }
      } catch (err) {
        console.error("Failed to parse WebSocket message:", err)
      }
    }

    ws.onerror = () => {
      setError("接続エラーが発生しました")
      setIsConnected(false)
    }

    ws.onclose = () => {
      setIsConnected(false)
    }

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close()
      }
    }
  }, [displayName, userId, navigate, handleRoomAvailable])

  const handleCancel = () => {
    navigate({ to: "/" })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center text-2xl">
            マッチング待機中
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col items-center gap-4">
            {isConnected ? (
              <>
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Users className="w-8 h-8 text-blue-600" />
                  </div>
                </div>
                <div className="text-center space-y-2">
                  <p className="text-lg font-medium text-gray-900">
                    部屋が作成されるまでお待ちください
                  </p>
                  {position !== null && (
                    <p className="text-sm text-gray-600">
                      待機位置: {position}番目
                    </p>
                  )}
                  <p className="text-sm text-gray-500">表示名: {displayName}</p>
                </div>
              </>
            ) : error ? (
              <>
                <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
                  <span className="text-3xl">⚠️</span>
                </div>
                <div className="text-center space-y-2">
                  <p className="text-lg font-medium text-red-600">
                    エラーが発生しました
                  </p>
                  <p className="text-sm text-gray-600">{error}</p>
                </div>
              </>
            ) : (
              <>
                <Loader2 className="w-20 h-20 text-blue-600 animate-spin" />
                <p className="text-lg font-medium text-gray-900">接続中...</p>
              </>
            )}
          </div>

          <div className="pt-4 border-t">
            <Button variant="outline" onClick={handleCancel} className="w-full">
              キャンセル
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
