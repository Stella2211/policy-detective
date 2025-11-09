/**
 * 共通の型定義
 */

/**
 * Cloudflare環境変数のバインディング型
 */
export type Bindings = {
  CARD_IMAGES: R2Bucket
  JWT_SECRET: string
  DISCORD_WEBHOOK_URL?: string
}
