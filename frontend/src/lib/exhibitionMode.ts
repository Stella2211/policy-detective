/**
 * 展示モードの管理
 * イベントなどに出展する際、ユーザー名の永続化を無効にするためのモード
 * localStorageに保存
 */

const EXHIBITION_MODE_KEY = "policy-detective-exhibition-mode"

/**
 * 展示モードが有効かどうかを取得
 * - localStorageに保存されている場合はそれを返す
 * - 保存されていない場合はfalseを返す
 * - SSR環境ではfalseを返す
 */
export function isExhibitionMode(): boolean {
  // SSR環境ではlocalStorageが利用できないため、falseを返す
  if (typeof window === "undefined") {
    return false
  }

  try {
    const storedValue = localStorage.getItem(EXHIBITION_MODE_KEY)
    return storedValue === "true"
  } catch (error) {
    console.warn("localStorage is not available:", error)
    return false
  }
}

/**
 * 展示モードを設定
 */
export function setExhibitionMode(enabled: boolean): void {
  // SSR環境ではlocalStorageが利用できないため、何もしない
  if (typeof window === "undefined") {
    return
  }

  try {
    if (enabled) {
      localStorage.setItem(EXHIBITION_MODE_KEY, "true")
    } else {
      localStorage.removeItem(EXHIBITION_MODE_KEY)
    }
  } catch (error) {
    console.warn("localStorage is not available:", error)
  }
}
