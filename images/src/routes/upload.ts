import { HTTPException } from "hono/http-exception"
import { nanoid } from "nanoid"
import { factory } from "../lib/factory"
import { logError } from "../lib/logger"
import { validateUploadFile } from "../schemas/upload"

/**
 * POST /upload - 画像をR2にアップロード
 */
export const upload = factory.createHandlers(async (c) => {
  try {
    const formData = await c.req.formData()
    const file = formData.get("file")

    if (!file || !(file instanceof File)) {
      throw new HTTPException(400, { message: "ファイルが見つかりません" })
    }

    // ファイルバリデーション（サイズと形式チェック）
    validateUploadFile(file) // エラー時はHTTPExceptionをスロー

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
    logError(c.env, "POST /upload", error)
    if (error instanceof HTTPException) {
      throw error
    }
    throw new HTTPException(500, { message: "アップロードに失敗しました" })
  }
})
