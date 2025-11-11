/**
 * localStorageデータの一括管理
 */

import { clearDisplayName } from "./displayName"
import { clearUserId } from "./userId"

/**
 * すべてのカードフラグをクリア
 * すべての部屋のフラグデータを削除します
 */
export function clearAllCardFlags(): void {
  if (typeof window === "undefined") {
    return
  }

  try {
    const STORAGE_KEY_PREFIX = "policy-detective:flags:"
    const keysToRemove: string[] = []

    // すべてのカードフラグキーを検索
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(STORAGE_KEY_PREFIX)) {
        keysToRemove.push(key)
      }
    }

    // 削除実行
    for (const key of keysToRemove) {
      localStorage.removeItem(key)
    }
  } catch (error) {
    console.error("Failed to clear all card flags:", error)
  }
}

/**
 * すべてのlocalStorageデータをクリア
 * - ユーザーID
 * - 表示名
 * - すべてのカードフラグ
 */
export function clearAllLocalStorageData(): void {
  if (typeof window === "undefined") {
    return
  }

  try {
    clearUserId()
    clearDisplayName()
    clearAllCardFlags()
  } catch (error) {
    console.error("Failed to clear all localStorage data:", error)
  }
}
