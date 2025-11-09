import type * as schema from "../db/schema"
import { getImagesBaseUrl as getImagesBaseUrlFromConfig } from "../config/constants"
import type { Bindings } from "./types"

/**
 * 画像サービスのベースURLを取得
 * @param env - Cloudflare環境変数
 * @returns 画像サービスのベースURL
 */
export function getImagesBaseUrl(env: Bindings): string {
  return getImagesBaseUrlFromConfig(env)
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
