import { Hono } from "hono"
import { zValidator } from "@hono/zod-validator"
import { cors } from "hono/cors"
import { nanoid } from "nanoid"
import { imageKeyParamSchema, validateUploadFile } from "./schemas/upload"

type Bindings = {
  CARD_IMAGES: R2Bucket
}

const app = new Hono<{ Bindings: Bindings }>()

// CORS設定
app.use("*", cors())

const routes = app
  .get("/", (c) => {
    return c.json({ message: "Policy Detective Images Service" })
  })
  /**
   * POST /upload - 画像をR2にアップロード
   */
  .post("/upload", async (c) => {
    try {
      const formData = await c.req.formData()
      const file = formData.get("file")

      if (!file || !(file instanceof File)) {
        return c.json({ error: "ファイルが見つかりません" }, 400)
      }

      // ファイルバリデーション（サイズと形式チェック）
      // validateUploadFile は常に Error をスローするため、型ガードは不要
      try {
        validateUploadFile(file)
      } catch (error) {
        return c.json({ error: (error as Error).message }, 400)
      }

      // ファイル拡張子を取得
      const extension = file.name.split(".").pop() || "jpg"

      // ユニークなキーを生成
      const key = `cards/${nanoid()}.${extension}`

      // R2にアップロード
      await c.env.CARD_IMAGES.put(key, file.stream(), {
        httpMetadata: {
          contentType: file.type,
        },
      })

      return c.json({ key }, 201)
    } catch (error) {
      console.error("Upload error:", error)
      return c.json({ error: "アップロードに失敗しました" }, 500)
    }
  })
  /**
   * GET /:key - R2から画像を取得
   */
  .get("/:key{.+}", zValidator("param", imageKeyParamSchema), async (c) => {
    try {
      const { key } = c.req.valid("param")

      const object = await c.env.CARD_IMAGES.get(key)

      if (!object) {
        return c.json({ error: "画像が見つかりません" }, 404)
      }

      const headers = new Headers()
      object.writeHttpMetadata(headers)
      headers.set("etag", object.httpEtag)
      headers.set("cache-control", "public, max-age=31536000, immutable")

      return new Response(object.body, {
        headers,
      })
    } catch (error) {
      console.error("Fetch error:", error)
      return c.json({ error: "画像の取得に失敗しました" }, 500)
    }
  })

export default app

export type AppType = typeof routes
