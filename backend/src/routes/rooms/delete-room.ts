import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { eq } from "drizzle-orm"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { roomIdParamSchema } from "../../schemas/rooms"
import * as schema from "../../db/schema"

/**
 * DELETE /rooms/:id - ルームを削除
 */
export const deleteRoom = factory.createHandlers(
  zValidator("param", roomIdParamSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const { id } = c.req.valid("param")

    const result = await db
      .delete(schema.rooms)
      .where(eq(schema.rooms.id, id))
      .returning()

    if (result.length === 0) {
      throw new HTTPException(404, { message: "Room not found" })
    }

    return c.json({ message: "Room deleted successfully" })
  },
)
