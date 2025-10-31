import type { Context } from "hono"
import * as schema from "../../db/schema"

type Bindings = CloudflareBindings

/**
 * 画像URLのベースURLを取得
 */
export const getImagesBaseUrl = (c: Context<{ Bindings: Bindings }>) => {
  const isProduction = c.env.ENVIRONMENT === "production"
  return isProduction
    ? "https://images.policy-detective.starry-night.dev"
    : "http://localhost:3002"
}

/**
 * カード情報にimageUrlを追加
 */
export const addImageUrl = (
  card: typeof schema.cards.$inferSelect,
  baseUrl: string,
) => {
  return {
    ...card,
    imageUrl: card.imageKey ? `${baseUrl}/${card.imageKey}` : null,
  }
}
