import { Send } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { GameState, PlayerRole } from "../../types/websocket"
import { Button } from "../ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Textarea } from "../ui/textarea"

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
  myPlayerId?: string | null
  gameStatus?: GameState["status"]
  onSendMessage?: (message: string) => void
}

// テキストエリア自動リサイズの定数
const LINE_HEIGHT = 24 // 1行の高さ (px)
const VERTICAL_PADDING = 16 // 上下のpadding合計 (py-2 = 8px × 2)
const MIN_ROWS = 1
const MAX_ROWS = 4
const AUTO_SCROLL_THRESHOLD = 100 // 最下部からの距離 (px)

export function GameChat({
  messages,
  myPlayerId,
  gameStatus,
  onSendMessage,
}: GameChatProps) {
  const [messageText, setMessageText] = useState("")
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // 新しいメッセージが追加されたら、最下部付近にいる場合のみ自動スクロール
  useEffect(() => {
    const container = scrollContainerRef.current
    const bottom = bottomRef.current

    if (container && bottom) {
      // 最下部から100px以内にいる場合のみ自動スクロール
      const isNearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        AUTO_SCROLL_THRESHOLD

      if (isNearBottom) {
        bottom.scrollIntoView({ behavior: "smooth" })
      }
    }
  }, [messages])

  // テキストエリアの自動リサイズ (1行〜4行)
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    // 高さをリセットして正確な scrollHeight を取得
    textarea.style.height = "auto"
    const minHeight = LINE_HEIGHT * MIN_ROWS + VERTICAL_PADDING
    const maxHeight = LINE_HEIGHT * MAX_ROWS + VERTICAL_PADDING

    const scrollHeight = textarea.scrollHeight
    const newHeight = Math.min(Math.max(scrollHeight, minHeight), maxHeight)

    textarea.style.height = `${newHeight}px`
  }, [messageText])

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (messageText.trim() && onSendMessage) {
      onSendMessage(messageText.trim())
      setMessageText("")
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Shift+Enter で送信
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
    // Enter のみは改行（デフォルト動作）
  }

  const canSendMessage =
    gameStatus === "questioning" || gameStatus === "finished"

  return (
    <Card className="bg-white border-gray-200 shadow-md flex flex-col h-full">
      <CardHeader className="shrink-0">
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
                      <p className="text-sm break-words whitespace-pre-wrap">
                        {msg.message}
                      </p>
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
          <form onSubmit={handleSendMessage} className="flex gap-2 shrink-0">
            <Textarea
              ref={textareaRef}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="メッセージを入力... (Shift+Enterで送信)"
              className="bg-white border-gray-300 text-gray-900 flex-1 resize-none overflow-y-auto"
              maxLength={500}
              rows={1}
              aria-label="チャットメッセージ入力"
              aria-describedby="chat-input-help"
            />
            <span id="chat-input-help" className="sr-only">
              Enterキーで改行、Shift+Enterで送信できます
            </span>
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
          <div className="text-center text-gray-600 text-sm shrink-0">
            ゲーム開始後にチャットできます
          </div>
        )}
      </CardContent>
    </Card>
  )
}
