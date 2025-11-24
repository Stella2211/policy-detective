import { useCallback, useEffect, useRef, useState } from "react"
import { getUserId } from "../lib/userId"
import { buildWebSocketUrl } from "../lib/websocket"
import { handleWebSocketMessage } from "../lib/websocket-message-handlers"
import type {
  ChatMessageNotification,
  ClientMessage,
  GameState,
  PlayerInfo,
  PlayerRole,
  ServerMessage,
} from "../types/websocket"
import type { ChatMessageInfo } from "../components/game/GameChat"

// チャットメッセージの最大保持件数（メモリ対策）
const MAX_CHAT_MESSAGES = 100

export interface UseGameWebSocketOptions {
  roomId: string
  displayName: string
  initialChatMessages?: ChatMessageInfo[]
  onOpen?: () => void
  onClose?: () => void
  onError?: (error: Event) => void
  onMatchingFailed?: (reason: string) => void
  onModerationError?: (message: string) => void
  onRoomConvertedToAi?: (addedRole: "politician" | "detective") => void
}

export interface UseGameWebSocketReturn {
  // 接続状態
  isConnected: boolean
  connectionError: string | null

  // プレイヤー情報
  myPlayerId: string | null
  myRole: PlayerRole | null
  players: PlayerInfo[]

  // ゲーム状態
  gameState: GameState | null

  // チャット
  chatMessages: ChatMessageInfo[]

  // アクション
  sendMessage: (message: ClientMessage) => void
  startMatchingEnd: () => void
  selectCard: (cardId: number) => void
  askQuestion: (questionText: string) => void
  answerQuestion: (
    questionId: string,
    answer: "yes" | "probably_yes" | "probably_no" | "no",
  ) => void
  guessCard: (cardId: number) => void
  sendChatMessage: (message: string) => void
  disconnect: () => void
}

export function useGameWebSocket(
  options: UseGameWebSocketOptions,
): UseGameWebSocketReturn {
  const {
    roomId,
    displayName,
    initialChatMessages = [],
    onOpen,
    onClose,
    onError,
    onMatchingFailed,
    onModerationError,
    onRoomConvertedToAi,
  } = options

  const wsRef = useRef<WebSocket | null>(null)
  const onOpenRef = useRef(onOpen)
  const onCloseRef = useRef(onClose)
  const onErrorRef = useRef(onError)
  const onMatchingFailedRef = useRef(onMatchingFailed)
  const onModerationErrorRef = useRef(onModerationError)
  const onRoomConvertedToAiRef = useRef(onRoomConvertedToAi)
  const myPlayerIdRef = useRef<string | null>(null)
  const displayNameRef = useRef(displayName)

  const [isConnected, setIsConnected] = useState(false)
  const [connectionError, setConnectionError] = useState<string | null>(null)

  const [myPlayerId, setMyPlayerId] = useState<string | null>(null)
  const [myRole, setMyRole] = useState<PlayerRole | null>(null)
  const [players, setPlayers] = useState<PlayerInfo[]>([])
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [chatMessages, setChatMessages] =
    useState<ChatMessageInfo[]>(initialChatMessages)

  // コールバック関数とdisplayNameを最新の状態に保つ
  useEffect(() => {
    onOpenRef.current = onOpen
    onCloseRef.current = onClose
    onErrorRef.current = onError
    onMatchingFailedRef.current = onMatchingFailed
    onModerationErrorRef.current = onModerationError
    onRoomConvertedToAiRef.current = onRoomConvertedToAi
    displayNameRef.current = displayName
  }, [
    onOpen,
    onClose,
    onError,
    onMatchingFailed,
    onModerationError,
    onRoomConvertedToAi,
    displayName,
  ])

  const sendMessage = useCallback((message: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    } else {
      console.error(
        "[useGameWebSocket] WebSocket is not OPEN. Current state:",
        wsRef.current?.readyState,
      )
    }
  }, [])

  const startMatchingEnd = useCallback(() => {
    sendMessage({ type: "start_matching_end" })
  }, [sendMessage])

  const selectCard = useCallback(
    (cardId: number) => {
      sendMessage({ type: "card_selected", cardId })
    },
    [sendMessage],
  )

  const askQuestion = useCallback(
    (questionText: string) => {
      sendMessage({ type: "question", questionText })
    },
    [sendMessage],
  )

  const answerQuestion = useCallback(
    (
      questionId: string,
      answer: "yes" | "probably_yes" | "probably_no" | "no",
    ) => {
      sendMessage({ type: "answer", questionId, answer })
    },
    [sendMessage],
  )

  const guessCard = useCallback(
    (cardId: number) => {
      sendMessage({ type: "guess", cardId })
    },
    [sendMessage],
  )

  const sendChatMessage = useCallback(
    (message: string) => {
      sendMessage({ type: "chat_message", message })
    },
    [sendMessage],
  )

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
  }, [])

  useEffect(() => {
    // displayNameが空の場合は接続しない
    if (!displayNameRef.current.trim()) {
      return
    }

    // WebSocket接続を確立
    const wsUrl = buildWebSocketUrl(`/ws/${roomId}`)

    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    // このWebSocketインスタンスが有効かどうかを追跡
    let isActive = true

    ws.onopen = () => {
      if (!isActive) {
        return
      }

      setIsConnected(true)
      setConnectionError(null)

      // ユーザーIDを取得（localStorageから取得または新規生成）
      const userId = getUserId()

      // 参加メッセージを送信
      ws.send(
        JSON.stringify({
          type: "join",
          userId,
          displayName: displayNameRef.current,
        }),
      )

      onOpenRef.current?.()
    }

    ws.onmessage = (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data) as ServerMessage

        // チャットメッセージを処理
        if (message.type === "chat_message") {
          const chatMsg = message as ChatMessageNotification
          setChatMessages((prev) => {
            const newMessages = [
              ...prev,
              {
                id: chatMsg.id,
                playerId: chatMsg.playerId,
                displayName: chatMsg.displayName,
                role: chatMsg.role,
                message: chatMsg.message,
                createdAt: new Date(chatMsg.createdAt),
              },
            ]
            // メモリ対策：最新MAX_CHAT_MESSAGES件のみ保持
            return newMessages.slice(-MAX_CHAT_MESSAGES)
          })
        } else {
          handleWebSocketMessage(message, {
            setMyRole,
            setPlayers,
            setGameState,
            setConnectionError,
            myPlayerIdRef,
            setMyPlayerId,
            displayNameRef,
            onMatchingFailed: onMatchingFailedRef.current,
            onModerationError: onModerationErrorRef.current,
            onRoomConvertedToAi: onRoomConvertedToAiRef.current,
          })
        }
      } catch (error) {
        console.error("Failed to parse WebSocket message:", error)
      }
    }

    ws.onerror = (error: Event) => {
      if (!isActive) return

      console.error("[WebSocket] onerror - エラーが発生しました", error)
      setConnectionError("接続エラーが発生しました")
      onErrorRef.current?.(error)
    }

    ws.onclose = (_event: CloseEvent) => {
      if (!isActive) return

      setIsConnected(false)
      onCloseRef.current?.()
    }

    return () => {
      isActive = false
      if (
        ws.readyState === WebSocket.OPEN ||
        ws.readyState === WebSocket.CONNECTING
      ) {
        ws.close()
      }
    }
  }, [roomId])

  return {
    isConnected,
    connectionError,
    myPlayerId,
    myRole,
    players,
    gameState,
    chatMessages,
    sendMessage,
    startMatchingEnd,
    selectCard,
    askQuestion,
    answerQuestion,
    guessCard,
    sendChatMessage,
    disconnect,
  }
}
