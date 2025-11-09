import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import * as schema from "../../db/schema"
import { eq } from "drizzle-orm"

/**
 * GET /settings/:key
 * 設定値を取得
 */
export const getSetting = factory.createHandlers(async (c) => {
  const key = c.req.param("key")
  if (!key) {
    return c.json({ error: "Key is required" }, 400)
  }

  const db = createDb(c.env.policy_detective_db)

  const setting = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, key))
    .get()

  if (!setting) {
    return c.json({ key, value: null }, 200)
  }

  return c.json({ key: setting.key, value: setting.value }, 200)
})
