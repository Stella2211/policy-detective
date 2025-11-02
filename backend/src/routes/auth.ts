import { createFactory } from "hono/factory"
import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { drizzle } from "drizzle-orm/d1"
import { eq, and, gt, lt } from "drizzle-orm"
import { sign, verify } from "hono/jwt"
import * as schema from "../db/schema"
import { verifyAuthCodeSchema, verifyTokenSchema } from "../schemas/auth"

type Bindings = Cloudflare.Env

const factory = createFactory<{ Bindings: Bindings }>()

/**
 * 8桁のランダムな認証コード（英大文字+数字）を生成
 * 暗号学的に安全な乱数生成器を使用
 */
function generateAuthCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  const array = new Uint8Array(8)
  crypto.getRandomValues(array)

  let code = ""
  for (let i = 0; i < 8; i++) {
    code += chars[array[i] % chars.length]
  }
  return code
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
export const requestAuthCode = factory.createHandlers(async (c) => {
  const db = drizzle(c.env.policy_detective_db, { schema })

  // Discord Webhook URLを環境変数から取得
  const webhookUrl = c.env.DISCORD_WEBHOOK_URL
  if (!webhookUrl) {
    throw new HTTPException(500, { message: "Discord Webhook URLが設定されていません" })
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
    console.error("Failed to send auth code:", error)
    throw new HTTPException(500, { message: "認証コードの送信に失敗しました" })
  }
})

/**
 * POST /admin/auth/verify-code
 * 認証コードを検証してJWTトークンを発行
 */
export const verifyAuthCode = factory.createHandlers(
  zValidator("json", verifyAuthCodeSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })

    const { code } = c.req.valid("json")

    const now = new Date()

    // データベースで有効な認証コードを検索（未使用 & 有効期限内）
    const authCodeRecords = await db
      .select()
      .from(schema.authCodes)
      .where(
        and(
          eq(schema.authCodes.code, code),
          eq(schema.authCodes.isUsed, false),
          gt(schema.authCodes.expiresAt, now),
        ),
      )
      .limit(1)

    if (authCodeRecords.length === 0) {
      throw new HTTPException(401, { message: "無効または期限切れの認証コードです" })
    }

    const authCodeRecord = authCodeRecords[0]

    // 認証コードを使用済みにマーク
    await db
      .update(schema.authCodes)
      .set({
        isUsed: true,
        usedAt: now,
      })
      .where(eq(schema.authCodes.id, authCodeRecord.id))

    // ログを記録
    await db.insert(schema.adminLogs).values({
      action: "login",
      details: JSON.stringify({ authCodeId: authCodeRecord.id }),
      ipAddress: c.req.header("cf-connecting-ip") || null,
      userAgent: c.req.header("user-agent") || null,
    })

    // JWT secretを取得（環境変数）
    const jwtSecret = c.env.JWT_SECRET
    if (!jwtSecret) {
      console.error("JWT_SECRET not configured")
      throw new HTTPException(500, { message: "サーバー設定エラー" })
    }

    // JWTトークンを生成（7日間の有効期限）
    const token = await sign(
      {
        sub: "admin",
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60, // 7日
      },
      jwtSecret,
    )

    return c.json({
      message: "認証に成功しました",
      token,
    })
  },
)

/**
 * POST /admin/auth/verify-token
 * JWTトークンを検証
 */
export const verifyToken = factory.createHandlers(
  zValidator("json", verifyTokenSchema),
  async (c) => {
    const { token } = c.req.valid("json")

    const jwtSecret = c.env.JWT_SECRET
    if (!jwtSecret) {
      console.error("JWT_SECRET not configured")
      throw new HTTPException(500, { message: "サーバー設定エラー" })
    }

    try {
      const payload = await verify(token, jwtSecret)

      if (payload.sub !== "admin") {
        throw new HTTPException(401, { message: "無効なトークンです" })
      }

      return c.json({
        valid: true,
      })
    } catch (error) {
      throw new HTTPException(401, { message: "無効なトークンです" })
    }
  },
)

/**
 * POST /admin/auth/cleanup-codes
 * 期限切れの認証コードを削除（24時間以上前に期限切れになったもの）
 */
export const cleanupAuthCodes = factory.createHandlers(async (c) => {
  const db = drizzle(c.env.policy_detective_db, { schema })

  // 24時間以上前に期限切れになった認証コードを削除
  const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const result = await db
    .delete(schema.authCodes)
    .where(lt(schema.authCodes.expiresAt, cutoffTime))
    .returning()

  return c.json({
    message: `${result.length}件の期限切れ認証コードを削除しました`,
    deletedCount: result.length,
  })
})
