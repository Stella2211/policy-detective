/**
 * Admin routes index
 * 管理者向けAPIエンドポイントの統合エクスポート
 */

export { getStats } from "./stats"
export { getLogs, getLogsValidator, createLog, createLogValidator } from "./logs"
export { getAdminGames, getAdminGameDetail, getAdminGameDetailValidator } from "./games"
