/**
 * バックエンドアプリケーション全体で使用する定数
 */

import type { Bindings } from "../lib/types"

/**
 * 画像サービスのベースURLを取得
 * @param env - Cloudflare環境変数
 * @returns 画像サービスのベースURL
 */
export function getImagesBaseUrl(env: Bindings): string {
  const isDevelopment = env.ENVIRONMENT === "development"
  return isDevelopment
    ? "http://localhost:18787"
    : "https://images.policy-detective.starry-night.dev"
}
