import { DurableObject } from "cloudflare:workers"

/**
 * 待機中の探偵情報
 */
interface WaitingDetective {
  userId: string
  displayName: string
  socket: WebSocket
  joinedAt: number
}

/**
 * サーバーからクライアントへのメッセージ型
 */
type ServerMessage =
  | {
      type: "room_available"
      roomId: string
      roomName: string
    }
  | {
      type: "waiting"
      position: number // 待機列の位置
    }
  | {
      type: "error"
      message: string
    }

/**
 * MatchmakingQueue Durable Object
 * 待機中の探偵を管理し、新しい部屋ができたら通知する
 */
export class MatchmakingQueue extends DurableObject {
  private waitingDetectives: Map<string, WaitingDetective> = new Map()

  constructor(state: DurableObjectState, env: Cloudflare.Env) {
    super(state, env)
  }

  /**
   * WebSocket接続を処理
   */
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    // WebSocketアップグレードのチェック
    const upgradeHeader = request.headers.get("Upgrade")
    if (!upgradeHeader || upgradeHeader !== "websocket") {
      // 新しい部屋の通知エンドポイント
      if (request.method === "POST" && url.pathname === "/notify-room") {
        return await this.handleRoomNotification(request)
      }
      return new Response("Expected Upgrade: websocket or POST /notify-room", {
        status: 426,
      })
    }

    // WebSocketペアを作成
    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair)

    // クエリパラメータからユーザー情報を取得
    const userId = url.searchParams.get("userId")
    const displayName = url.searchParams.get("displayName")

    if (!userId || !displayName) {
      return new Response("Missing userId or displayName", { status: 400 })
    }

    server.accept()

    // 待機中の探偵として登録
    const detective: WaitingDetective = {
      userId,
      displayName,
      socket: server,
      joinedAt: Date.now(),
    }
    this.waitingDetectives.set(userId, detective)

    // 待機中であることを通知
    const position =
      Array.from(this.waitingDetectives.keys()).indexOf(userId) + 1
    this.sendMessage(server, {
      type: "waiting",
      position,
    })

    // WebSocketクローズ時の処理
    server.addEventListener("close", () => {
      this.waitingDetectives.delete(userId)
    })

    server.addEventListener("error", () => {
      this.waitingDetectives.delete(userId)
    })

    // クライアント側のWebSocketを返す
    return new Response(null, {
      status: 101,
      webSocket: client,
    })
  }

  /**
   * 新しい部屋作成の通知を処理
   */
  private async handleRoomNotification(request: Request): Promise<Response> {
    try {
      const body = (await request.json()) as {
        roomId: string
        roomName: string
      }

      // 待機中の探偵全員に通知
      for (const detective of this.waitingDetectives.values()) {
        this.sendMessage(detective.socket, {
          type: "room_available",
          roomId: body.roomId,
          roomName: body.roomName,
        })
      }

      // 通知後、待機リストをクリア
      this.waitingDetectives.clear()

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      })
    } catch (error) {
      return new Response(
        JSON.stringify({
          error: error instanceof Error ? error.message : "Unknown error",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      )
    }
  }

  /**
   * WebSocketにメッセージを送信
   */
  private sendMessage(socket: WebSocket, message: ServerMessage): void {
    try {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message))
      }
    } catch (error) {
      console.error("Failed to send message:", error)
    }
  }
}
