import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { verify } from "hono/jwt"
import { factory } from "../../lib/factory"
import { logError } from "../../lib/logger"
import { verifyTokenSchema } from "../../schemas/auth"

/**
 * POST /auth/verify-token
 * JWTトークンを検証
 */
export const verifyToken = factory.createHandlers(
  zValidator("json", verifyTokenSchema),
  async (c) => {
    const { token } = c.req.valid("json")

    const jwtSecret = c.env.JWT_SECRET
    if (!jwtSecret) {
      logError(
        c.env,
        "POST /auth/verify-token",
        new Error("JWT_SECRET not configured"),
      )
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
