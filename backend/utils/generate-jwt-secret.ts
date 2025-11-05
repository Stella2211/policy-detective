#!/usr/bin/env bun
/**
 * JWT Secret生成ツール
 *
 * 暗号学的に安全なJWT secretを生成します。
 * 本番環境用に推奨される長さ（64文字以上）のsecretを作成します。
 *
 * 使い方:
 * ```bash
 * cd backend
 * bun run utils/generate-jwt-secret.ts
 * ```
 *
 * 生成されたsecretは以下のように設定してください：
 * - 開発環境: backend/.dev.vars に JWT_SECRET=<生成された値> として追加
 * - 本番環境: wrangler secret put JWT_SECRET で設定
 */

import { randomBytes } from "node:crypto"

/**
 * 暗号学的に安全なランダムなJWT secretを生成します
 *
 * @param byteLength - 生成するバイト数（デフォルト: 64バイト = 512ビット）
 * @param encoding - エンコード形式（"base64" | "hex"）
 * @returns 生成されたsecret文字列
 */
function generateJwtSecret(
  byteLength = 64,
  encoding: "base64" | "hex" = "base64",
): string {
  const buffer = randomBytes(byteLength)

  if (encoding === "base64") {
    // base64url形式（URL safe）に変換
    return buffer
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=/g, "")
  }

  return buffer.toString("hex")
}

/**
 * メイン処理
 */
function main(): void {
  console.log("🔐 JWT Secret生成ツール\n")

  // base64url形式（推奨）
  const base64Secret = generateJwtSecret(64, "base64")
  console.log("📋 Base64url形式（推奨）:")
  console.log(`   ${base64Secret}`)
  console.log(`   長さ: ${base64Secret.length}文字\n`)

  // hex形式（代替）
  const hexSecret = generateJwtSecret(64, "hex")
  console.log("📋 Hex形式:")
  console.log(`   ${hexSecret}`)
  console.log(`   長さ: ${hexSecret.length}文字\n`)

  console.log("✅ 使用方法:")
  console.log("   開発環境: backend/.dev.vars に以下を追加")
  console.log(`   JWT_SECRET=${base64Secret}`)
  console.log("")
  console.log("   本番環境: 以下のコマンドで設定")
  console.log("   cd backend")
  console.log(`   echo '${base64Secret}' | wrangler secret put JWT_SECRET`)
}

// スクリプトとして直接実行された場合のみmain()を実行
if (import.meta.main) {
  main()
}

// テストやインポートのためにexport
export { generateJwtSecret }
