import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { and, eq, gt } from "drizzle-orm"
import { sign } from "hono/jwt"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { getClientIp, getUserAgent } from "../../lib/request-helpers"
import { logError } from "../../lib/logger"
import { verifyAuthCodeSchema } from "../../schemas/auth"
import * as schema from "../../db/schema"

/**
 * POST /auth/verify-code
 * 認証コードを検証してJWTトークンを発行
 */
export const verifyAuthCode = factory.createHandlers(
  zValidator("json", verifyAuthCodeSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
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
      throw new HTTPException(401, {
        message: "無効または期限切れの認証コードです",
      })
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
    const ipAddress = getClientIp(c)
    const userAgent = getUserAgent(c)

    await db.insert(schema.adminLogs).values({
      action: "login",
      details: JSON.stringify({ authCodeId: authCodeRecord.id }),
      ipAddress,
      userAgent,
    })

    // JWT secretを取得（環境変数）
    const jwtSecret = c.env.JWT_SECRET
    if (!jwtSecret) {
      logError(
        c.env,
        "POST /auth/verify-code",
        new Error("JWT_SECRET not configured"),
      )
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
