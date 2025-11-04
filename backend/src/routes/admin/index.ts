/**
 * Admin routes index
 * 管理者向けAPIエンドポイントの統合エクスポート
 */

export { getStats } from "./stats"
export { createLog, getLogs } from "./logs"
export { getAdminGameDetail, getAdminGames } from "./games"
export { deleteAdminRoom, getAdminRooms, stopMatching } from "./rooms"
