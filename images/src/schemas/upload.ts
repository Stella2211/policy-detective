import { z } from "zod"

/**
 * GET /:key - 画像取得のパラメータバリデーション
 */
export const imageKeyParamSchema = z.object({
  key: z.string().min(1, "画像キーは必須です").regex(/^cards\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/, "無効な画像キー形式です"),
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
    throw new Error("ファイルサイズが大きすぎます（最大5MB）")
  }

  // 画像形式チェック
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ]
  if (!allowedTypes.includes(file.type)) {
    throw new Error("サポートされていないファイル形式です。JPEG、PNG、WEBP、GIFのみ対応しています")
  }

  return true
}
