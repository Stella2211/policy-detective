/**
 * Admin routes index
 * 管理者向けAPIエンドポイントの統合エクスポート
 */

export { getStats } from "./stats/index"
export { createLog, getLogs } from "./logs/index"
export {
  deleteAdminRoom,
  getAdminRoomDetail,
  getAdminRooms,
  stopMatching,
} from "./rooms/index"
