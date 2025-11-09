import { HTTPException } from "hono/http-exception"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { generateAuthCode, sendAuthCodeToDiscord } from "../../lib/auth-code"
import { logError } from "../../lib/logger"
import * as schema from "../../db/schema"

/**
 * POST /auth/request-code
 * 認証コードを生成してDiscord Webhookで送信
 */
export const requestAuthCode = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)

  // Discord Webhook URLを環境変数から取得
  const webhookUrl = c.env.DISCORD_WEBHOOK_URL
  if (!webhookUrl) {
    throw new HTTPException(500, {
      message: "Discord Webhook URLが設定されていません",
    })
  }

  // 8桁の認証コードを生成
  const code = generateAuthCode()

  // 15分後の有効期限を設定
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000)

  try {
    // データベースに保存（先に保存してからDiscordに送信）
    await db.insert(schema.authCodes).values({
      code,
      isUsed: false,
      expiresAt,
    })

    // Discord Webhookに送信
    await sendAuthCodeToDiscord(webhookUrl, code)

    return c.json({ message: "認証コードをDiscordに送信しました" })
  } catch (error) {
    logError(c.env, "POST /auth/request-code", error)
    throw new HTTPException(500, { message: "認証コードの送信に失敗しました" })
  }
})
