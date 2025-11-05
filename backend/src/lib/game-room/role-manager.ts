import type { GameRoomContext } from "./types"

/**
 * 役割を自動割り当て
 * 政治家1人、探偵最大3人
 */
export function assignRoles(ctx: GameRoomContext): void {
  if (!ctx.gameState) return

  const allPlayerIds = Array.from(ctx.sessions.keys())

  // 探偵役を割り当て（最大3人）
  ctx.gameState.detectivePlayerIds = []

  for (const playerId of allPlayerIds) {
    const session = ctx.sessions.get(playerId)
    if (!session) continue

    // 政治家プレイヤーはスキップ
    if (
      playerId === ctx.gameState.politicianPlayerId ||
      session.info.role === "politician"
    ) {
      continue
    }

    // 探偵役として明示的に設定されているプレイヤー
    if (session.info.role === "detective") {
      if (ctx.gameState.detectivePlayerIds.length < 3) {
        ctx.gameState.detectivePlayerIds.push(playerId)
      }
    } else {
      // 役割が未設定の場合は探偵を割り当て（最大3人まで）
      if (ctx.gameState.detectivePlayerIds.length < 3) {
        ctx.gameState.detectivePlayerIds.push(playerId)
        session.info.role = "detective"
      }
    }
  }
}
