/**
 * エラーレスポンスの型ガード
 */
export interface ErrorResponse {
  error?: string
  message?: string
}

export function isErrorResponse(obj: unknown): obj is ErrorResponse {
  return (
    typeof obj === "object" &&
    obj !== null &&
    ("error" in obj || "message" in obj)
  )
}

/**
 * 画像アップロードレスポンスの型ガード
 */
export interface UploadResponse {
  key: string
}

export function isUploadResponse(obj: unknown): obj is UploadResponse {
  return (
    typeof obj === "object" &&
    obj !== null &&
    "key" in obj &&
    typeof (obj as UploadResponse).key === "string"
  )
}
