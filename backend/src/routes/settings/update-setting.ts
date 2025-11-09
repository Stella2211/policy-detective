import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import * as schema from "../../db/schema"
import { eq, sql } from "drizzle-orm"
import { zValidator } from "@hono/zod-validator"
import { updateSettingSchema } from "../../schemas/settings"

/**
 * PUT /settings/:key
 * 設定値を更新（JWT認証必須）
 */
export const updateSetting = factory.createHandlers(
  zValidator("json", updateSettingSchema),
  async (c) => {
    const key = c.req.param("key")
    if (!key) {
      return c.json({ error: "Key is required" }, 400)
    }

    const body = c.req.valid("json")
    const db = createDb(c.env.policy_detective_db)

    // 設定が既に存在するか確認
    const existing = await db
      .select()
      .from(schema.settings)
      .where(eq(schema.settings.key, key))
      .get()

    if (existing) {
      // 更新
      await db
        .update(schema.settings)
        .set({
          value: body.value,
          updatedAt: sql`(unixepoch())`,
        })
        .where(eq(schema.settings.key, key))
    } else {
      // 新規作成
      await db.insert(schema.settings).values({
        key,
        value: body.value,
      })
    }

    return c.json({ key, value: body.value }, 200)
  },
)
