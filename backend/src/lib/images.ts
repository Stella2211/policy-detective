import type * as schema from "../db/schema"
import { IMAGES_BASE_URL } from "../config/constants"

/**
 * 画像サービスのベースURLを取得
 * @returns 画像サービスのベースURL
 */
export function getImagesBaseUrl(): string {
  return IMAGES_BASE_URL
}

/**
 * カード情報にimageUrlを追加
 * @param card - カード情報
 * @param baseUrl - 画像サービスのベースURL
 * @returns imageUrlを追加したカード情報
 */
export function addImageUrl(
  card: typeof schema.cards.$inferSelect,
  baseUrl: string,
) {
  return {
    ...card,
    imageUrl: card.imageKey ? `${baseUrl}/${card.imageKey}` : null,
  }
}
