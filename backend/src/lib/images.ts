import type * as schema from "../db/schema"
import type { Bindings } from "./types"

/**
 * 画像サービスのベースURLを取得
 * @param env - Cloudflare環境変数
 * @returns 画像サービスのベースURL
 */
export function getImagesBaseUrl(env: Bindings): string {
  const isProduction = env.ENVIRONMENT !== "development"
  return isProduction
    ? "https://images.policy-detective.starry-night.dev"
    : "http://localhost:3002"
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
