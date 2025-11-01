import { useEffect, useRef, useState, useCallback } from "react"
import type {
  ClientMessage,
  ServerMessage,
  PlayerInfo,
  GameState,
  PlayerRole,
} from "../types/websocket"
import { getUserId } from "../lib/userId"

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
  const displayNameRef = useRef(displayName)

  const [isConnected, setIsConnected] = useState(false)
  const [connectionError, setConnectionError] = useState<string | null>(null)

  const [myPlayerId, setMyPlayerId] = useState<string | null>(null)
  const [myRole, setMyRole] = useState<PlayerRole | null>(null)
  const [players, setPlayers] = useState<PlayerInfo[]>([])
  const [gameState, setGameState] = useState<GameState | null>(null)

  // コールバック関数とdisplayNameを最新の状態に保つ
  useEffect(() => {
    onOpenRef.current = onOpen
    onCloseRef.current = onClose
    onErrorRef.current = onError
    displayNameRef.current = displayName
  }, [onOpen, onClose, onError, displayName])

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
    console.log("[useGameWebSocket] useEffect実行 - WebSocket接続を確立します", { roomId, displayName: displayNameRef.current })

    // WebSocket接続を確立
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
    const wsUrl = `${protocol}//${window.location.hostname}:8787/ws/${roomId}`

    console.log("[useGameWebSocket] WebSocketを作成します", wsUrl)
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    // このWebSocketインスタンスが有効かどうかを追跡
    let isActive = true

    ws.onopen = () => {
      if (!isActive) {
        console.log("[WebSocket] onopen - すでに無効なWebSocketなのでスキップします")
        return
      }
      console.log("[WebSocket] onopen - 接続が確立されました", { roomId, displayName: displayNameRef.current })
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
      console.log("[WebSocket] onmessage - メッセージを受信しました", event.data)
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
                (p) => p.displayName === displayNameRef.current,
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
            setGameState((prevState) => {
              if (prevState) {
                return {
                  ...prevState,
                  status: "questioning",
                }
              }
              return prevState
            })
            break

          case "question":
            // 質問追加
            setGameState((prevState) => {
              if (prevState) {
                return {
                  ...prevState,
                  questions: [...prevState.questions, message.question],
                  questionsCount: prevState.questionsCount + 1,
                }
              }
              return prevState
            })
            break

          case "answer":
            // 回答更新
            setGameState((prevState) => {
              if (prevState) {
                return {
                  ...prevState,
                  questions: prevState.questions.map((q) =>
                    q.id === message.questionId
                      ? {
                          ...q,
                          answer: message.answer,
                          answeredAt: new Date().toISOString(),
                        }
                      : q,
                  ),
                }
              }
              return prevState
            })
            break

          case "game_finished":
            // ゲーム終了
            setGameState((prevState) => {
              if (prevState) {
                return {
                  ...prevState,
                  status: "finished",
                  result: message.result,
                  selectedCardId: message.selectedCardId,
                  guessedCardId: message.guessedCardId,
                }
              }
              return prevState
            })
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
      if (!isActive) {
        console.log("[WebSocket] onerror - すでに無効なWebSocketなのでスキップします")
        return
      }
      console.error("[WebSocket] onerror - エラーが発生しました", error)
      setConnectionError("接続エラーが発生しました")
      onErrorRef.current?.(error)
    }

    ws.onclose = (event: CloseEvent) => {
      if (!isActive) {
        console.log("[WebSocket] onclose - すでに無効なWebSocketなのでスキップします")
        return
      }
      console.log("[WebSocket] onclose - 接続が閉じられました", { code: event.code, reason: event.reason, wasClean: event.wasClean })
      setIsConnected(false)
      onCloseRef.current?.()
    }

    return () => {
      console.log("[useGameWebSocket] クリーンアップ実行 - WebSocket接続を閉じます", { readyState: ws.readyState })
      isActive = false
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close()
      }
    }
  }, [roomId]) // displayNameを依存配列から削除（refで管理）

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
