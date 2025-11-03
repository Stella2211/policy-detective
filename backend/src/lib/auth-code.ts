import { HTTPException } from "hono/http-exception"

/**
 * 8桁のランダムな認証コード（英大文字+数字）を生成
 * 暗号学的に安全な乱数生成器を使用
 * @returns 8桁の認証コード
 */
export function generateAuthCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  const array = new Uint8Array(8)
  crypto.getRandomValues(array)

  let code = ""
  for (let i = 0; i < 8; i++) {
    code += chars[array[i] % chars.length]
  }
  return code
}

/**
 * Discord Webhookに認証コードを送信
 * @param webhookUrl - Discord Webhook URL
 * @param code - 認証コード
 * @throws {HTTPException} 送信に失敗した場合
 */
export async function sendAuthCodeToDiscord(
  webhookUrl: string,
  code: string,
): Promise<void> {
  // テスト環境の場合は実際にWebhookを呼び出さない
  if (
    webhookUrl === "https://discord.com/api/webhooks/test/test" ||
    webhookUrl.includes("/test/")
  ) {
    console.log(`[TEST] Auth code generated: ${code}`)
    return
  }

  const message = {
    content: `🔐 **管理画面ログイン認証コード**\n\n認証コード: \`${code}\`\n\nこのコードを管理画面で入力してください。`,
    username: "政策探偵 管理システム",
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  })

  if (!response.ok) {
    throw new HTTPException(500, {
      message: `Discord webhook failed: ${response.status}`,
    })
  }
}
