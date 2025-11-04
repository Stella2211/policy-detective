/**
 * Admin routes index
 * 管理者向けAPIエンドポイントの統合エクスポート
 */

export { getStats } from "./stats"
export { createLog, getLogs } from "./logs"
export {
  deleteAdminRoom,
  getAdminRoomDetail,
  getAdminRooms,
  stopMatching,
} from "./rooms"
