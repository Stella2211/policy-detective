/**
 * ユーザーIDの管理
 * ページリロード時も永続化するために、localStorageに保存
 */

const USER_ID_KEY = "policy-detective-user-id"

// UUID v4形式のバリデーション用正規表現
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * ユーザーIDを取得または生成
 * - localStorageに保存されている場合はそれを返す
 * - 保存されていない場合は新しいUUIDを生成して保存
 * - SSR環境では一時的なUUIDを返す
 */
export function getUserId(): string {
  // SSR環境ではlocalStorageとcrypto.randomUUID()が利用できないため、
  // 一時的なIDを返す（クライアントサイドで再生成される）
  if (typeof window === "undefined") {
    return "00000000-0000-4000-8000-000000000000" // ダミーUUID
  }

  try {
    // localStorageから取得を試みる
    const storedUserId = localStorage.getItem(USER_ID_KEY)

    // 既存のIDを検証
    if (storedUserId && UUID_REGEX.test(storedUserId)) {
      return storedUserId
    }

    // 無効な場合は新しいIDを生成
    const newUserId = crypto.randomUUID()

    // localStorageに保存
    localStorage.setItem(USER_ID_KEY, newUserId)

    return newUserId
  } catch (error) {
    // localStorageが使用できない場合はメモリ内でのみ保持
    console.warn("localStorage is not available:", error)
    return crypto.randomUUID()
  }
}

/**
 * ユーザーIDをクリア（デバッグ用）
 */
export function clearUserId(): void {
  // SSR環境ではlocalStorageが利用できないため、何もしない
  if (typeof window === "undefined") {
    return
  }

  localStorage.removeItem(USER_ID_KEY)
}
