import { useEffect, useState, useCallback } from "react"

const STORAGE_KEY_PREFIX = "policy-detective:flags:"

/**
 * カードフラグ管理フック
 *
 * localStorageを使用してカードのフラグ状態を永続化します。
 * - roomId単位で管理（他の部屋のデータと混ざらない）
 * - リロード後も状態を保持
 * - 部屋を離れる際に古いデータをクリーンアップ
 *
 * @param roomId - 現在のルームID
 * @returns フラグ状態とトグル関数、クリーンアップ関数
 */
export function useCardFlags(roomId: string) {
  const [flaggedCardIds, setFlaggedCardIds] = useState<Set<number>>(() => {
    // 初期化時にlocalStorageから読み込み
    const storageKey = `${STORAGE_KEY_PREFIX}${roomId}`
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const cardIds = JSON.parse(stored) as number[]
        return new Set(cardIds)
      }
    } catch (error) {
      console.error("Failed to load flagged cards from localStorage:", error)
    }
    return new Set()
  })

  // フラグ状態が変更されたらlocalStorageに保存
  useEffect(() => {
    const storageKey = `${STORAGE_KEY_PREFIX}${roomId}`
    try {
      const cardIds = Array.from(flaggedCardIds)
      localStorage.setItem(storageKey, JSON.stringify(cardIds))
    } catch (error) {
      console.error("Failed to save flagged cards to localStorage:", error)
    }
  }, [flaggedCardIds, roomId])

  // フラグのトグル
  const toggleFlag = useCallback((cardId: number) => {
    setFlaggedCardIds((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(cardId)) {
        newSet.delete(cardId)
      } else {
        newSet.add(cardId)
      }
      return newSet
    })
  }, [])

  // 現在の部屋のフラグをクリア（新しいゲームを始める際に使用）
  const clearFlags = useCallback(() => {
    setFlaggedCardIds(new Set())
  }, [])

  // 古い部屋のデータをクリーンアップ（他の部屋に移動する際に使用）
  const cleanupOldRoomData = useCallback(
    (currentRoomId: string) => {
      try {
        // すべてのlocalStorageキーをチェック
        const keysToRemove: string[] = []
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)
          if (key?.startsWith(STORAGE_KEY_PREFIX)) {
            // 現在の部屋以外のデータを削除対象に
            const roomIdFromKey = key.replace(STORAGE_KEY_PREFIX, "")
            if (roomIdFromKey !== currentRoomId) {
              keysToRemove.push(key)
            }
          }
        }
        // 削除実行
        keysToRemove.forEach((key) => localStorage.removeItem(key))
      } catch (error) {
        console.error("Failed to cleanup old room data:", error)
      }
    },
    [],
  )

  // コンポーネントマウント時に古いデータをクリーンアップ
  useEffect(() => {
    cleanupOldRoomData(roomId)
  }, [roomId, cleanupOldRoomData])

  return {
    flaggedCardIds,
    toggleFlag,
    clearFlags,
  }
}
