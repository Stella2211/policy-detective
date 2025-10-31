import type { Context } from "hono"
import { drizzle } from "drizzle-orm/d1"
import { eq } from "drizzle-orm"
import * as schema from "../db/schema"

type Bindings = CloudflareBindings

/**
 * 6桁のランダムな認証コードを生成
 */
function generateAuthCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/**
 * Discord Webhookに認証コードを送信
 */
async function sendAuthCodeToDiscord(
  webhookUrl: string,
  code: string,
): Promise<void> {
  const message = {
    content: `🔐 **管理画面ログイン認証コード**\n\n認証コード: \`${code}\`\n\nこのコードを管理画面で入力してください。`,
    username: "政策探偵 管理システム",
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  })

  if (!response.ok) {
    throw new Error(`Discord webhook failed: ${response.status}`)
  }
}

/**
 * POST /admin/auth/request-code
 * 認証コードを生成してDiscord Webhookで送信
 */
export const requestAuthCode = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })

  // Discord Webhook URLを環境変数から取得
  const webhookUrl = c.env.DISCORD_WEBHOOK_URL
  if (!webhookUrl) {
    return c.json(
      { error: "Discord Webhook URLが設定されていません" },
      500,
    )
  }

  // 6桁の認証コードを生成
  const code = generateAuthCode()

  try {
    // Discord Webhookに送信
    await sendAuthCodeToDiscord(webhookUrl, code)

    // データベースに保存
    await db.insert(schema.authCodes).values({
      code,
      isUsed: false,
    })

    return c.json({ success: true, message: "認証コードをDiscordに送信しました" })
  } catch (error) {
    console.error("Failed to send auth code:", error)
    return c.json(
      { error: "認証コードの送信に失敗しました" },
      500,
    )
  }
}

/**
 * POST /admin/auth/verify-code
 * 認証コードを検証
 */
export const verifyAuthCode = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })

  const body = await c.req.json()
  const { code } = body

  if (!code || typeof code !== "string") {
    return c.json({ error: "認証コードが必要です" }, 400)
  }

  // データベースで認証コードを検索
  const authCodeRecords = await db
    .select()
    .from(schema.authCodes)
    .where(eq(schema.authCodes.code, code))
    .limit(1)

  if (authCodeRecords.length === 0) {
    return c.json({ error: "無効な認証コードです" }, 401)
  }

  const authCodeRecord = authCodeRecords[0]

  // 既に使用済みかチェック（要件では有効期限なしだが、一度使ったら使用済みにする）
  if (authCodeRecord.isUsed) {
    return c.json({ error: "この認証コードは既に使用されています" }, 401)
  }

  // 認証コードを使用済みにマーク
  await db
    .update(schema.authCodes)
    .set({
      isUsed: true,
      usedAt: new Date(),
    })
    .where(eq(schema.authCodes.id, authCodeRecord.id))

  // ログを記録
  await db.insert(schema.adminLogs).values({
    action: "login",
    details: JSON.stringify({ authCodeId: authCodeRecord.id }),
    ipAddress: c.req.header("cf-connecting-ip") || null,
    userAgent: c.req.header("user-agent") || null,
  })

  return c.json({ success: true, message: "認証に成功しました" })
}
