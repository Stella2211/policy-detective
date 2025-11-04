/**
 * AIプレイヤー管理モジュール
 * 各機能を専門モジュールから再エクスポート
 */

// AIプレイヤーのセットアップ
export { addAiPolitician, addAiDetective } from "./ai-players/setup"

// AI政治家の行動
export {
  handleAiCardSelection,
  handleAiAnswer,
} from "./ai-players/politician-actions"

// AI探偵の行動
export {
  handleAiDetectiveQuestion,
  handleAiDetectiveGuess,
} from "./ai-players/detective-actions"

// DB操作
export { updateRoomAiMode } from "./ai-players/room-db"
