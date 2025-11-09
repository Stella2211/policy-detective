import { and, eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../../db/schema"
import type { GameRoomContext, PlayerSession } from "../types"
import { cancelDisconnectTimer } from "../disconnect-timer-manager"
import { scheduleMatchingTimeout } from "../matching-timeout-manager"

// UUID v4形式のバリデーション用正規表現
export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * 既存のセッションを検索（再接続用）
 */
export function findExistingSession(
  ctx: GameRoomContext,
  userId: string,
): { session: PlayerSession; playerId: string } | null {
  for (const [id, session] of ctx.sessions) {
    if (session.userId === userId) {
      return { session, playerId: id }
    }
  }
  return null
}

/**
 * ゲーム状態内のプレイヤーIDを更新
 */
export function updatePlayerIdInGameState(
  ctx: GameRoomContext,
  oldId: string,
  newId: string,
): void {
  if (!ctx.gameState) return

  if (ctx.gameState.politicianPlayerId === oldId) {
    ctx.gameState.politicianPlayerId = newId
  }
  ctx.gameState.detectivePlayerIds = ctx.gameState.detectivePlayerIds.map(
    (id) => (id === oldId ? newId : id),
  )
}

/**
 * 同じ表示名の古い接続を削除
 */
export function removeDuplicateDisplayName(
  ctx: GameRoomContext,
  displayName: string,
  userId: string,
): void {
  const toRemove: string[] = []
  for (const [existingId, existingSession] of ctx.sessions) {
    if (
      existingSession.info.displayName === displayName &&
      existingSession.userId !== userId
    ) {
      try {
        existingSession.socket.close()
      } catch (e) {
        console.error(`[JOIN-ERROR] Failed to close duplicate session:`, e)
      }
      toRemove.push(existingId)
    }
  }

  for (const id of toRemove) {
    ctx.sessions.delete(id)
  }
}

/**
 * ホストの役割を取得
 */
export async function getHostRole(
  ctx: GameRoomContext,
  userId: string,
): Promise<"politician" | "detective"> {
  const db = drizzle(ctx.env.policy_detective_db, { schema })
  const existingDbSession = await db
    .select()
    .from(schema.playerSessions)
    .where(
      and(
        eq(schema.playerSessions.userId, userId),
        eq(schema.playerSessions.roomId, ctx.roomId),
      ),
    )
    .limit(1)

  if (existingDbSession.length > 0) {
    const dbRole = existingDbSession[0].role
    if (dbRole === "politician" || dbRole === "detective") {
      return dbRole
    }
  }
  return "politician" // デフォルトは政治家
}

/**
 * ゲーム状態を初期化または更新
 */
export async function initializeOrUpdateGameState(
  ctx: GameRoomContext,
  playerId: string,
  isHost: boolean,
): Promise<void> {
  if (!ctx.gameState) {
    const newGameState = {
      gameId: crypto.randomUUID(),
      status: "matching" as const,
      politicianPlayerId: isHost ? playerId : undefined,
      detectivePlayerIds: isHost ? [] : [playerId],
      questionsCount: 0,
      questions: [],
    }
    ctx.setGameState(newGameState)
    // contextのgameStateプロパティも更新（setGameStateだけでは、既に渡されたcontextオブジェクトは更新されない）
    ctx.gameState = newGameState
    await ctx.persistGameState()

    // マッチングタイムアウトタイマーを設定（1時間後）
    await scheduleMatchingTimeout(ctx)
  } else {
    if (isHost) {
      ctx.gameState.politicianPlayerId = playerId
    } else {
      ctx.gameState.detectivePlayerIds.push(playerId)
    }
    await ctx.persistGameState()
  }
}

/**
 * 切断タイマーをキャンセル（該当する役割の場合）
 */
export async function cancelTimerIfNeeded(
  ctx: GameRoomContext,
  role: "politician" | "detective",
): Promise<void> {
  if (!ctx.disconnectTimerInfo) return

  const shouldCancel =
    (ctx.disconnectTimerInfo.role === "politician" && role === "politician") ||
    (ctx.disconnectTimerInfo.role === "detective" && role === "detective")

  if (shouldCancel) {
    await cancelDisconnectTimer(ctx)
  }
}
