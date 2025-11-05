import { IMAGES_BASE_URL } from "../config/constants"

/**
 * 画像サービスのベースURLを取得
 */
export function getImagesBaseUrl(): string {
  return IMAGES_BASE_URL
}

/**
 * imageKeyから完全な画像URLを生成
 */
export function getImageUrl(imageKey: string | null): string | null {
  if (!imageKey) return null
  return `${IMAGES_BASE_URL}/${imageKey}`
}
