import type { Context } from "hono"
import { eq } from "drizzle-orm"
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

/**
 * GET /rooms/:id - ルーム詳細を取得
 */
export const getRoom = async (c: Context<{ Bindings: Bindings }>) => {
	const db = drizzle(c.env.policy_detective_db, { schema })
	const id = c.req.param("id")

	const room = await db
		.select()
		.from(schema.rooms)
		.where(eq(schema.rooms.id, id))
		.limit(1)

	if (room.length === 0) {
		return c.json({ error: "Room not found" }, 404)
	}

	return c.json(room[0])
}

/**
 * POST /rooms - ルームを作成
 */
export const createRoom = async (c: Context<{ Bindings: Bindings }>) => {
	const db = drizzle(c.env.policy_detective_db, { schema })
	const body = await c.req.json()

	// UUIDの生成
	const roomId = crypto.randomUUID()

	const result = await db
		.insert(schema.rooms)
		.values({
			id: roomId,
			name: body.name,
			isPublic: body.isPublic ?? true,
			password: body.password || null,
			maxPlayers: body.maxPlayers || 3,
		})
		.returning()

	return c.json(result[0], 201)
}

/**
 * POST /rooms/:id/join - ルームに参加
 */
export const joinRoom = async (c: Context<{ Bindings: Bindings }>) => {
	const db = drizzle(c.env.policy_detective_db, { schema })
	const id = c.req.param("id")
	const body = await c.req.json()

	// ルームの存在確認
	const room = await db
		.select()
		.from(schema.rooms)
		.where(eq(schema.rooms.id, id))
		.limit(1)

	if (room.length === 0) {
		return c.json({ error: "Room not found" }, 404)
	}

	// パスワードチェック（非公開ルームの場合）
	if (!room[0].isPublic && room[0].password !== body.password) {
		return c.json({ error: "Invalid password" }, 403)
	}

	// セッションIDの生成
	const sessionId = crypto.randomUUID()

	// プレイヤーセッションを作成
	const result = await db
		.insert(schema.playerSessions)
		.values({
			id: sessionId,
			roomId: id,
			displayName: body.displayName,
			role: null, // 役割は後で割り当て
		})
		.returning()

	return c.json(result[0], 201)
}

/**
 * DELETE /rooms/:id - ルームを削除
 */
export const deleteRoom = async (c: Context<{ Bindings: Bindings }>) => {
	const db = drizzle(c.env.policy_detective_db, { schema })
	const id = c.req.param("id")

	const result = await db
		.delete(schema.rooms)
		.where(eq(schema.rooms.id, id))
		.returning()

	if (result.length === 0) {
		return c.json({ error: "Room not found" }, 404)
	}

	return c.json({ message: "Room deleted successfully" })
}
