import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../../../db/schema"
import type { GameRoomContext } from "../types"

/**
 * DBのルームのAI対戦モードフラグを更新
 */
export async function updateRoomAiMode(
  ctx: GameRoomContext,
  isAiGame: boolean,
): Promise<void> {
  try {
    const db = drizzle(ctx.env.policy_detective_db, { schema })

    await db
      .update(schema.rooms)
      .set({ isAiGame })
      .where(eq(schema.rooms.id, ctx.roomId))

  } catch (error) {
    console.error("Failed to update room AI mode in DB:", error)
  }
}
