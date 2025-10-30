import type { Context } from "hono"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"

type Bindings = CloudflareBindings

/**
 * GET /rooms - ルーム一覧を取得
 */
export const getRooms = async (c: Context<{ Bindings: Bindings }>) => {
	const db = drizzle(c.env.policy_detective_db, { schema })
	const rooms = await db.select().from(schema.rooms)
	return c.json(rooms)
}
