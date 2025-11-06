import { useState, useRef, useEffect } from "react"
import { Send } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import type { PlayerRole, GameState } from "../../types/websocket"

export interface ChatMessageInfo {
  id: number
  playerId: string
  displayName: string
  role: PlayerRole
  message: string
  createdAt: Date
}

export interface GameChatProps {
  messages: ChatMessageInfo[]
  myRole?: PlayerRole | null
  myPlayerId?: string | null
  gameStatus?: GameState["status"]
  onSendMessage?: (message: string) => void
}

export function GameChat({
  messages,
  myRole,
  myPlayerId,
  gameStatus,
  onSendMessage,
}: GameChatProps) {
  const [messageText, setMessageText] = useState("")
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // 新しいメッセージが追加されたら、最下部付近にいる場合のみ自動スクロール
  useEffect(() => {
    const container = scrollContainerRef.current
    const bottom = bottomRef.current

    if (container && bottom) {
      // 最下部から100px以内にいる場合のみ自動スクロール
      const isNearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        100

      if (isNearBottom) {
        bottom.scrollIntoView({ behavior: "smooth" })
      }
    }
  }, [messages])

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (messageText.trim() && onSendMessage) {
      onSendMessage(messageText.trim())
      setMessageText("")
    }
  }

  const canSendMessage =
    gameStatus === "questioning" || gameStatus === "finished"

  return (
    <Card className="bg-white border-gray-200 shadow-md flex flex-col h-full">
      <CardHeader className="flex-shrink-0">
        <CardTitle className="text-gray-900 text-xl">チャット</CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col min-h-0">
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto pr-4 mb-4"
        >
          {messages.length === 0 ? (
            <div className="text-center py-8 text-gray-600">
              まだメッセージがありません
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => {
                const isMyMessage = msg.playerId === myPlayerId
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMyMessage ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg p-3 ${
                        isMyMessage
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-900"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`text-xs font-medium ${
                            isMyMessage ? "text-blue-100" : "text-gray-600"
                          }`}
                        >
                          {msg.displayName}
                        </span>
                        <span
                          className={`text-xs ${
                            isMyMessage ? "text-blue-200" : "text-gray-500"
                          }`}
                        >
                          {msg.role === "politician" ? "政治家" : "探偵"}
                        </span>
                        <span
                          className={`text-xs ${
                            isMyMessage ? "text-blue-200" : "text-gray-400"
                          }`}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString("ja-JP", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-sm break-words">{msg.message}</p>
                    </div>
                  </div>
                )
              })}
              {/* 自動スクロール用の要素 */}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {canSendMessage && (
          <form
            onSubmit={handleSendMessage}
            className="flex gap-2 flex-shrink-0"
          >
            <Input
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="メッセージを入力..."
              className="bg-white border-gray-300 text-gray-900 flex-1"
              maxLength={500}
              aria-label="チャットメッセージ入力"
            />
            <Button
              type="submit"
              disabled={!messageText.trim()}
              className="bg-blue-600 hover:bg-blue-700"
              aria-label="メッセージを送信"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        )}

        {!canSendMessage && (
          <div className="text-center text-gray-600 text-sm flex-shrink-0">
            ゲーム開始後にチャットできます
          </div>
        )}
      </CardContent>
    </Card>
  )
}
