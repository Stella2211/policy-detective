import { zValidator } from "@hono/zod-validator"
import { HTTPException } from "hono/http-exception"
import { factory } from "../lib/factory"
import { logError } from "../lib/logger"
import { imageKeyParamSchema } from "../schemas/upload"

/**
 * GET /:key - R2から画像を取得
 */
export const getImage = factory.createHandlers(
  zValidator("param", imageKeyParamSchema),
  async (c) => {
    try {
      const { key } = c.req.valid("param")

      const object = await c.env.CARD_IMAGES.get(key)

      if (!object) {
        throw new HTTPException(404, { message: "画像が見つかりません" })
      }

      const headers = new Headers()
      object.writeHttpMetadata(headers)
      headers.set("etag", object.httpEtag)
      headers.set("cache-control", "public, max-age=31536000, immutable")

      return new Response(object.body, {
        headers,
      })
    } catch (error) {
      logError(c.env, "GET /:key", error)
      if (error instanceof HTTPException) {
        throw error
      }
      throw new HTTPException(500, { message: "画像の取得に失敗しました" })
    }
  },
)
