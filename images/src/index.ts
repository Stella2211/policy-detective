import { Hono } from "hono"
import { HTTPException } from "hono/http-exception"
import { cors } from "hono/cors"
import { nanoid } from "nanoid"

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
        throw new HTTPException(400, { message: "ファイルが見つかりません" })
      }

      // ファイルサイズチェック (5MB制限)
      const maxSize = 5 * 1024 * 1024
      if (file.size > maxSize) {
        throw new HTTPException(400, { message: "ファイルサイズが大きすぎます（最大5MB）" })
      }

      // 画像形式チェック
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
      ]
      if (!allowedTypes.includes(file.type)) {
        throw new HTTPException(400, { message: "サポートされていないファイル形式です" })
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
      if (error instanceof HTTPException) {
        throw error
      }
      throw new HTTPException(500, { message: "アップロードに失敗しました" })
    }
  })
  /**
   * GET /:key - R2から画像を取得
   */
  .get("/:key{.+}", async (c) => {
    try {
      const key = c.req.param("key")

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
      console.error("Fetch error:", error)
      if (error instanceof HTTPException) {
        throw error
      }
      throw new HTTPException(500, { message: "画像の取得に失敗しました" })
    }
  })

export default app

export type AppType = typeof routes
