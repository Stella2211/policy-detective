import { useEffect, useRef, useState, useCallback } from "react"
import type {
  ClientMessage,
  ServerMessage,
  PlayerInfo,
  GameState,
  PlayerRole,
} from "../types/websocket"

export interface UseGameWebSocketOptions {
  roomId: string
  displayName: string
  onOpen?: () => void
  onClose?: () => void
  onError?: (error: Event) => void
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

  // アクション
  sendMessage: (message: ClientMessage) => void
  selectCard: (cardId: number) => void
  askQuestion: (questionText: string) => void
  answerQuestion: (
    questionId: string,
    answer: "yes" | "probably_yes" | "probably_no" | "no",
  ) => void
  guessCard: (cardId: number) => void
  disconnect: () => void
}

export function useGameWebSocket(
  options: UseGameWebSocketOptions,
): UseGameWebSocketReturn {
  const { roomId, displayName, onOpen, onClose, onError } = options

  const wsRef = useRef<WebSocket | null>(null)
  const onOpenRef = useRef(onOpen)
  const onCloseRef = useRef(onClose)
  const onErrorRef = useRef(onError)
  const myPlayerIdRef = useRef<string | null>(null)

  const [isConnected, setIsConnected] = useState(false)
  const [connectionError, setConnectionError] = useState<string | null>(null)

  const [myPlayerId, setMyPlayerId] = useState<string | null>(null)
  const [myRole, setMyRole] = useState<PlayerRole | null>(null)
  const [players, setPlayers] = useState<PlayerInfo[]>([])
  const [gameState, setGameState] = useState<GameState | null>(null)

  // コールバック関数を最新の状態に保つ
  useEffect(() => {
    onOpenRef.current = onOpen
    onCloseRef.current = onClose
    onErrorRef.current = onError
  }, [onOpen, onClose, onError])

  const sendMessage = useCallback((message: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    }
  }, [])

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

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
  }, [])

  useEffect(() => {
    // WebSocket接続を確立
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
    const wsUrl = `${protocol}//${window.location.hostname}:8787/ws/${roomId}`

    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      setIsConnected(true)
      setConnectionError(null)

      // 参加メッセージを送信
      ws.send(
        JSON.stringify({
          type: "join",
          displayName,
        }),
      )

      onOpenRef.current?.()
    }

    ws.onmessage = (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data) as ServerMessage

        switch (message.type) {
          case "role_assigned":
            setMyRole(message.role)
            break

          case "player_joined":
            // players_updateで完全なリストが送られてくるため、ここでは何もしない
            break

          case "player_left":
            // players_updateで完全なリストが送られてくるため、ここでは何もしない
            break

          case "players_update":
            setPlayers(message.players)
            setGameState(message.gameState)
            // 自分のIDと役割を特定
            if (!myPlayerIdRef.current) {
              const me = message.players.find(
                (p) => p.displayName === displayName,
              )
              if (me) {
                myPlayerIdRef.current = me.id
                setMyPlayerId(me.id)
                setMyRole(me.role)
              }
            } else {
              // IDが既に設定されている場合でも、役割を更新
              const me = message.players.find(
                (p) => p.id === myPlayerIdRef.current,
              )
              if (me) {
                setMyRole(me.role)
              }
            }
            break

          case "game_started":
            setGameState(message.gameState)
            break

          case "card_selected":
            // カード選択通知
            if (gameState) {
              setGameState({
                ...gameState,
                status: "questioning",
              })
            }
            break

          case "question":
            // 質問追加
            if (gameState) {
              setGameState({
                ...gameState,
                questions: [...gameState.questions, message.question],
                questionsCount: gameState.questionsCount + 1,
              })
            }
            break

          case "answer":
            // 回答更新
            if (gameState) {
              setGameState({
                ...gameState,
                questions: gameState.questions.map((q) =>
                  q.id === message.questionId
                    ? {
                        ...q,
                        answer: message.answer,
                        answeredAt: new Date().toISOString(),
                      }
                    : q,
                ),
              })
            }
            break

          case "game_finished":
            // ゲーム終了
            if (gameState) {
              setGameState({
                ...gameState,
                status: "finished",
                result: message.result,
                selectedCardId: message.selectedCardId,
                guessedCardId: message.guessedCardId,
              })
            }
            break

          case "error":
            setConnectionError(message.message)
            break
        }
      } catch (error) {
        console.error("Failed to parse WebSocket message:", error)
      }
    }

    ws.onerror = (error: Event) => {
      console.error("WebSocket error:", error)
      setConnectionError("接続エラーが発生しました")
      onErrorRef.current?.(error)
    }

    ws.onclose = () => {
      setIsConnected(false)
      onCloseRef.current?.()
    }

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close()
      }
    }
  }, [roomId, displayName])

  return {
    isConnected,
    connectionError,
    myPlayerId,
    myRole,
    players,
    gameState,
    sendMessage,
    selectCard,
    askQuestion,
    answerQuestion,
    guessCard,
    disconnect,
  }
}
