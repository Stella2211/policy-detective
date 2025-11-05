/**
 * アプリケーション全体で使用する定数
 * すべてのURL定数は本番環境のものを使用
 */

/**
 * バックエンドAPIのベースURL
 */
export const BACKEND_URL = "https://api.policy-detective.starry-night.dev"

/**
 * 画像サービスのベースURL
 */
export const IMAGES_BASE_URL =
  "https://images.policy-detective.starry-night.dev"

/**
 * WebSocketプロトコル
 * 本番環境では常にwss:を使用
 */
export const WS_PROTOCOL = "wss:"

/**
 * WebSocketサーバーのホスト
 */
export const WS_HOST = "api.policy-detective.starry-night.dev"

/**
 * WebSocketのベースURL
 */
export const WS_BASE_URL = `${WS_PROTOCOL}//${WS_HOST}`
