/**
 * アプリケーション全体で使用する定数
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
 * WebSocketプロトコル
 */
export const WS_PROTOCOL = isDevelopment ? "ws:" : "wss:"

/**
 * WebSocketサーバーのホスト
 */
export const WS_HOST = isDevelopment
  ? "localhost:8787"
  : "api.policy-detective.starry-night.dev"

/**
 * WebSocketのベースURL
 */
export const WS_BASE_URL = `${WS_PROTOCOL}//${WS_HOST}`
