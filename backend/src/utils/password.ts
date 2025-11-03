/**
 * 8桁の英数字パスワードをランダム生成
 * 大文字と数字のみを使用（混同しやすい文字は除外）
 */
export function generateRoomPassword(): string {
  // 混同しやすい文字を除外: 0, O, 1, I, L
  const chars = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
  let password = ""

  for (let i = 0; i < 8; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length)
    password += chars[randomIndex]
  }

  return password
}
