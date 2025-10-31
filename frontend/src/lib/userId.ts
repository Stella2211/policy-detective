/**
 * ユーザーIDの管理
 * ページリロード時も永続化するために、localStorageに保存
 */

const USER_ID_KEY = "policy-detective-user-id"

/**
 * ユーザーIDを取得または生成
 * - localStorageに保存されている場合はそれを返す
 * - 保存されていない場合は新しいUUIDを生成して保存
 */
export function getUserId(): string {
  // localStorageから取得を試みる
  const storedUserId = localStorage.getItem(USER_ID_KEY)

  if (storedUserId) {
    return storedUserId
  }

  // 新しいUUIDを生成
  const newUserId = crypto.randomUUID()

  // localStorageに保存
  localStorage.setItem(USER_ID_KEY, newUserId)

  return newUserId
}

/**
 * ユーザーIDをクリア（デバッグ用）
 */
export function clearUserId(): void {
  localStorage.removeItem(USER_ID_KEY)
}
