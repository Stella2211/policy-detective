/**
 * エラーロギング機能
 * エラーをコンソールに出力し、Discord Webhookで管理者に通知する
 */

import type { Bindings } from "./types"

/**
 * エラー情報をフォーマットして文字列に変換
 */
function formatError(error: unknown): string {
  if (error instanceof Error) {
    return `${error.name}: ${error.message}\n${error.stack || ""}`
  }
  if (typeof error === "string") {
    return error
  }
  try {
    return JSON.stringify(error, null, 2)
  } catch {
    return String(error)
  }
}

/**
 * Discord Webhookにエラーを送信
 * @param webhookUrl - Discord Webhook URL
 * @param context - エラーのコンテキスト（どこで発生したか）
 * @param error - エラーオブジェクト
 */
async function sendErrorToDiscord(
  webhookUrl: string,
  context: string,
  error: unknown,
): Promise<void> {
  // テスト環境の場合は実際にWebhookを呼び出さない
  if (
    webhookUrl === "https://discord.com/api/webhooks/test/test" ||
    webhookUrl.includes("/test/")
  ) {
    return
  }

  const errorMessage = formatError(error)
  const timestamp = new Date().toISOString()

  // Discord Webhookのメッセージサイズ制限（2000文字）を考慮
  const maxErrorLength = 1500
  const truncatedError =
    errorMessage.length > maxErrorLength
      ? `${errorMessage.substring(0, maxErrorLength)}...\n(truncated)`
      : errorMessage

  const message = {
    content: `🚨 **Backend Error**\n\n**Context:** ${context}\n**Time:** ${timestamp}\n\n\`\`\`\n${truncatedError}\n\`\`\``,
    username: "政策探偵 Backend",
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    })

    if (!response.ok) {
      // Discord送信に失敗してもアプリケーションは継続
      console.error(
        `Failed to send error to Discord: ${response.status} ${response.statusText}`,
      )
    }
  } catch (discordError) {
    // Discord送信のエラーは無視（無限ループを防ぐ）
    console.error("Discord webhook error:", discordError)
  }
}

/**
 * エラーをログに記録し、Discord Webhookで通知する
 * @param env - Cloudflare環境変数
 * @param context - エラーのコンテキスト（どこで発生したか）
 * @param error - エラーオブジェクト
 *
 * @example
 * ```typescript
 * try {
 *   // 何らかの処理
 * } catch (error) {
 *   logError(c.env, "POST /auth/request-code", error)
 *   throw new HTTPException(500, { message: "Internal server error" })
 * }
 * ```
 */
export function logError(
  env: Bindings,
  context: string,
  error: unknown,
): void {
  // コンソールにエラーを出力（従来の動作を維持）
  console.error(`[${context}]`, error)

  // Discord Webhookに非同期で送信（送信結果を待たない）
  const webhookUrl = env.DISCORD_WEBHOOK_URL
  if (webhookUrl) {
    // 非同期で送信するが、awaitしない（エラー処理を遅延させない）
    void sendErrorToDiscord(webhookUrl, context, error)
  }
}
