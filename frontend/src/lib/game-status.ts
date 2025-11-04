import type { GameState, PlayerRole } from "../types/websocket"

/**
 * ゲームステータスメッセージを取得
 */
export function getStatusMessage(
  gameState: GameState | null,
  myRole: PlayerRole | null,
): string {
  if (!gameState) {
    return "ゲームを待っています..."
  }

  switch (gameState.status) {
    case "matching":
      return "プレイヤーを待っています..."
    case "card_selecting":
      if (myRole === "politician") {
        return "カードを選択してください"
      }
      return "政治家がカードを選択中..."
    case "questioning":
      return "質問フェーズ"
    case "finished":
      if (gameState.result === "detective_win") {
        return "探偵の勝利！"
      }
      return "政治家の勝利！"
    default:
      return ""
  }
}

/**
 * ゲームステータスバッジの色を取得
 */
export function getStatusBadgeColor(gameState: GameState | null): string {
  if (!gameState) return "bg-gray-100 text-gray-700 border-gray-300"

  switch (gameState.status) {
    case "matching":
      return "bg-yellow-100 text-yellow-700 border-yellow-300"
    case "card_selecting":
      return "bg-blue-100 text-blue-700 border-blue-300"
    case "questioning":
      return "bg-blue-100 text-blue-700 border-blue-300"
    case "finished":
      if (gameState.result === "detective_win") {
        return "bg-green-100 text-green-700 border-green-300"
      }
      return "bg-purple-100 text-purple-700 border-purple-300"
    default:
      return "bg-gray-100 text-gray-700 border-gray-300"
  }
}

/**
 * プレイヤーロールバッジの色を取得
 */
export function getRoleBadgeColor(role: PlayerRole): string {
  switch (role) {
    case "politician":
      return "bg-purple-100 text-purple-700 border-purple-300"
    case "detective":
      return "bg-blue-100 text-blue-700 border-blue-300"
    case "spectator":
      return "bg-gray-100 text-gray-700 border-gray-300"
  }
}

/**
 * プレイヤーロールの日本語名を取得
 */
export function getRoleDisplayName(role: PlayerRole): string {
  switch (role) {
    case "politician":
      return "政治家"
    case "detective":
      return "探偵"
    case "spectator":
      return "観戦者"
  }
}
