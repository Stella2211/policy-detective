/**
 * 画像ファイルのバリデーション
 */
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]

export function validateImageFile(file: File): void {
  // ファイルサイズチェック
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("ファイルサイズが大きすぎます（最大5MB）")
  }

  // 画像形式チェック
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("サポートされていないファイル形式です")
  }
}
