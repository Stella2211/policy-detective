import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { renderHook, waitFor } from "@testing-library/react"
import { useGameWebSocket } from "./useGameWebSocket"
import type { ServerMessage } from "../types/websocket"

// Track the current WebSocket instance
let currentWebSocket: MockWebSocket | null = null

// Mock WebSocket
class MockWebSocket {
  static OPEN = 1
  static CONNECTING = 0

  readyState = MockWebSocket.CONNECTING
  url: string
  onopen: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  sentMessages: string[] = []

  constructor(url: string) {
    this.url = url
    currentWebSocket = this
    // Simulate connection opening
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN
      if (this.onopen) {
        this.onopen(new Event("open"))
      }
    }, 0)
  }

  send(data: string): void {
    this.sentMessages.push(data)
  }

  close(): void {
    this.readyState = 3 // CLOSED
    if (this.onclose) {
      this.onclose(new CloseEvent("close", { wasClean: true }))
    }
  }

  // Helper to simulate receiving messages
  simulateMessage(message: ServerMessage): void {
    if (this.onmessage) {
      this.onmessage(
        new MessageEvent("message", { data: JSON.stringify(message) }),
      )
    }
  }
}

describe("useGameWebSocket", () => {
  beforeEach(() => {
    // Replace global WebSocket with mock
    global.WebSocket = MockWebSocket as unknown as typeof WebSocket
    currentWebSocket = null
  })

  afterEach(() => {
    vi.clearAllMocks()
    currentWebSocket = null
  })

  it("should establish WebSocket connection", async () => {
    const onOpen = vi.fn()

    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
        onOpen,
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    expect(onOpen).toHaveBeenCalled()
  })

  it("should handle role assignment", async () => {
    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    // Simulate role assignment message
    const ws = global.WebSocket as unknown as MockWebSocket
    ws.simulateMessage({
      type: "role_assigned",
      role: "detective",
    })

    await waitFor(() => {
      expect(result.current.myRole).toBe("detective")
    })
  })

  it("should update players list", async () => {
    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    const ws = global.WebSocket as unknown as MockWebSocket
    ws.simulateMessage({
      type: "players_update",
      players: [
        {
          id: "player-1",
          displayName: "Test Player",
          role: "detective",
          isHost: false,
          isConnected: true,
        },
        {
          id: "player-2",
          displayName: "Player 2",
          role: "politician",
          isHost: true,
          isConnected: true,
        },
      ],
      gameState: {
        gameId: "game-1",
        status: "matching",
        detectivePlayerIds: [],
        spectatorPlayerIds: [],
        questionsCount: 0,
        questions: [],
      },
    })

    await waitFor(() => {
      expect(result.current.players).toHaveLength(2)
      expect(result.current.myPlayerId).toBe("player-1")
      expect(result.current.myRole).toBe("detective")
    })
  })

  it("should handle game start", async () => {
    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    const ws = global.WebSocket as unknown as MockWebSocket
    ws.simulateMessage({
      type: "game_started",
      gameState: {
        gameId: "game-1",
        status: "card_selecting",
        detectivePlayerIds: [],
        spectatorPlayerIds: [],
        questionsCount: 0,
        questions: [],
      },
    })

    await waitFor(() => {
      expect(result.current.gameState?.status).toBe("card_selecting")
    })
  })

  it("should handle questions and answers", async () => {
    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    // Initialize game state
    const ws = global.WebSocket as unknown as MockWebSocket
    ws.simulateMessage({
      type: "game_started",
      gameState: {
        gameId: "game-1",
        status: "questioning",
        detectivePlayerIds: [],
        spectatorPlayerIds: [],
        questionsCount: 0,
        questions: [],
        selectedCardId: 1,
      },
    })

    // Add a question
    ws.simulateMessage({
      type: "question",
      question: {
        id: "q1",
        questionNumber: 1,
        questionText: "Is this related to economy?",
        askerPlayerId: "player-1",
        askerDisplayName: "Test Player",
      },
    })

    await waitFor(() => {
      expect(result.current.gameState?.questions).toHaveLength(1)
      expect(result.current.gameState?.questionsCount).toBe(1)
    })

    // Add an answer
    ws.simulateMessage({
      type: "answer",
      questionId: "q1",
      answer: "yes",
    })

    await waitFor(() => {
      expect(result.current.gameState?.questions[0].answer).toBe("yes")
    })
  })

  it("should send card selection message", async () => {
    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    result.current.selectCard(5)

    await waitFor(() => {
      expect(currentWebSocket?.sentMessages).toContainEqual(
        JSON.stringify({ type: "card_selected", cardId: 5 }),
      )
    })
  })

  it("should send question message", async () => {
    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    result.current.askQuestion("Is this policy related to education?")

    await waitFor(() => {
      expect(currentWebSocket?.sentMessages).toContainEqual(
        JSON.stringify({
          type: "question",
          questionText: "Is this policy related to education?",
        }),
      )
    })
  })

  it("should handle connection errors", async () => {
    const onError = vi.fn()

    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
        onError,
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    const ws = global.WebSocket as unknown as MockWebSocket
    ws.simulateMessage({
      type: "error",
      message: "Connection error occurred",
    })

    await waitFor(() => {
      expect(result.current.connectionError).toBe("Connection error occurred")
    })
  })

  it("should disconnect properly", async () => {
    const onClose = vi.fn()

    const { result } = renderHook(() =>
      useGameWebSocket({
        roomId: "test-room",
        displayName: "Test Player",
        onClose,
      }),
    )

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true)
    })

    result.current.disconnect()

    await waitFor(() => {
      expect(result.current.isConnected).toBe(false)
    })

    expect(onClose).toHaveBeenCalled()
  })
})
