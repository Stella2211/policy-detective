import { z } from "zod"
import { HTTPException } from "hono/http-exception"

/**
 * GET /:key - 画像取得のパラメータバリデーション
 * nanoidはデフォルトでURL-safe文字（A-Za-z0-9_-）を使用し、21文字の文字列を生成
 * 将来的に他のフォルダ（avatars/など）にも対応できるよう柔軟なパターンを使用
 */
export const imageKeyParamSchema = z.object({
  key: z
    .string()
    .min(1, "画像キーは必須です")
    .regex(
      /^[a-zA-Z0-9_\/-]+\.(jpg|jpeg|png|webp|gif)$/i,
      "無効な画像キー形式です",
    ),
})

/**
 * POST /upload - 画像アップロードのバリデーション
 * FormDataの検証用
 */
export const validateUploadFile = (file: unknown): file is File => {
  if (!(file instanceof File)) {
    return false
  }

  // ファイルサイズチェック (5MB制限)
  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    throw new HTTPException(400, {
      message: "ファイルサイズが大きすぎます（最大5MB）",
    })
  }

  // 画像形式チェック
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"]
  if (!allowedTypes.includes(file.type)) {
    throw new HTTPException(400, {
      message:
        "サポートされていないファイル形式です。JPEG、PNG、WEBP、GIFのみ対応しています",
    })
  }

  return true
}
