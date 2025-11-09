/**
 * 管理画面アプリケーション全体で使用する定数
 */

/**
 * 開発環境かどうか
 */
const isDevelopment = import.meta.env.MODE === "development"

/**
 * バックエンドAPIのベースURL
 */
export const BACKEND_URL = isDevelopment
  ? "http://localhost:8787"
  : "https://api.policy-detective.starry-night.dev"

/**
 * 画像サービスのベースURL
 */
export const IMAGES_BASE_URL = isDevelopment
  ? "http://localhost:18787"
  : "https://images.policy-detective.starry-night.dev"

/**
 * 認証トークンのローカルストレージキー
 */
export const AUTH_TOKEN_KEY = "admin_auth_token"
