/**
 * 表示名の管理
 * ページリロード時も永続化するために、localStorageに保存
 */

const DISPLAY_NAME_KEY = "policy-detective-display-name"

/**
 * 表示名を取得
 * - localStorageに保存されている場合はそれを返す
 * - 保存されていない場合は空文字を返す
 */
export function getDisplayName(): string {
  try {
    const storedDisplayName = localStorage.getItem(DISPLAY_NAME_KEY)
    return storedDisplayName || ""
  } catch (error) {
    console.warn("localStorage is not available:", error)
    return ""
  }
}

/**
 * 表示名を保存
 */
export function saveDisplayName(displayName: string): void {
  try {
    const trimmedName = displayName.trim()
    if (trimmedName) {
      localStorage.setItem(DISPLAY_NAME_KEY, trimmedName)
    } else {
      // 空文字の場合は削除
      localStorage.removeItem(DISPLAY_NAME_KEY)
    }
  } catch (error) {
    console.warn("localStorage is not available:", error)
  }
}

/**
 * 表示名をクリア（デバッグ用）
 */
export function clearDisplayName(): void {
  try {
    localStorage.removeItem(DISPLAY_NAME_KEY)
  } catch (error) {
    console.warn("localStorage is not available:", error)
  }
}
