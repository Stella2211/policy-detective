import { describe, it, expect, beforeEach } from "vitest"
import { env } from "cloudflare:test"
import { drizzle } from "drizzle-orm/d1"
import { eq } from "drizzle-orm"
import * as schema from "../db/schema"
import { verify } from "hono/jwt"
import { testClient } from "../test-helpers"

describe("Auth API", () => {
  let db: ReturnType<typeof drizzle>

  beforeEach(async () => {
    db = drizzle(env.policy_detective_db, { schema })
    // 既存の認証コードをクリーンアップ
    await db.delete(schema.authCodes)
  })

  describe("POST /auth/request-code", () => {
    it("認証コードを生成してDiscordに送信する", async () => {
      const response = await testClient.auth["request-code"].$post()

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data).toHaveProperty("message")

      // データベースに認証コードが保存されているか確認
      const authCodes = await db.select().from(schema.authCodes)
      expect(authCodes.length).toBe(1)
      expect(authCodes[0].code).toMatch(/^[A-Z0-9]{8}$/)
      expect(authCodes[0].isUsed).toBe(false)
    })
  })

  describe("POST /auth/verify-code", () => {
    it("有効な認証コードでJWTトークンを発行する", async () => {
      // まず認証コードを生成
      const requestResponse = await testClient.auth["request-code"].$post()
      expect(requestResponse.status).toBe(200)

      // 生成された認証コードを取得
      const authCodes = await db.select().from(schema.authCodes)
      expect(authCodes.length).toBe(1)
      const code = authCodes[0].code

      // 認証コードを検証
      const verifyResponse = await testClient.auth["verify-code"].$post({
        json: { code },
      })

      expect(verifyResponse.status).toBe(200)
      const data = await verifyResponse.json()
      expect(data).toHaveProperty("token")

      // トークンを検証
      const payload = await verify(data.token, env.JWT_SECRET)
      expect(payload.sub).toBe("admin")

      // 認証コードが使用済みになっているか確認
      const updatedAuthCodes = await db.select().from(schema.authCodes)
      expect(updatedAuthCodes[0].isUsed).toBe(true)
      expect(updatedAuthCodes[0].usedAt).toBeTruthy()

      // ログが記録されているか確認
      const logs = await db
        .select()
        .from(schema.adminLogs)
        .where(eq(schema.adminLogs.action, "login"))
      expect(logs.length).toBe(1)
    })

    it("無効な認証コードでエラーを返す", async () => {
      const response = await testClient.auth["verify-code"].$post({
        json: { code: "INVALID1" },
      })

      expect(response.status).toBe(401)
      const data = await response.json()
      expect(data).toHaveProperty("message")
    })

    it("形式が正しくない認証コードでエラーを返す", async () => {
      const response = await testClient.auth["verify-code"].$post({
        json: { code: "abc" }, // 8桁未満
      })

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data).toHaveProperty("message")
    })

    it("使用済みの認証コードでエラーを返す", async () => {
      // 認証コードを生成
      const requestResponse = await testClient.auth["request-code"].$post()
      expect(requestResponse.status).toBe(200)

      const authCodes = await db.select().from(schema.authCodes)
      const code = authCodes[0].code

      // 一度目の検証（成功）
      const firstVerify = await testClient.auth["verify-code"].$post({
        json: { code },
      })
      expect(firstVerify.status).toBe(200)

      // 二度目の検証（失敗）
      const secondVerify = await testClient.auth["verify-code"].$post({
        json: { code },
      })
      expect(secondVerify.status).toBe(401)
      const data = await secondVerify.json()
      expect(data).toHaveProperty("message")
    })

    it("期限切れの認証コードでエラーを返す", async () => {
      // 期限切れの認証コードを手動で作成
      const expiredCode = "EXPIRED1"
      await db.insert(schema.authCodes).values({
        code: expiredCode,
        isUsed: false,
        expiresAt: new Date(Date.now() - 60 * 1000), // 1分前に期限切れ
      })

      const response = await testClient.auth["verify-code"].$post({
        json: { code: expiredCode },
      })

      expect(response.status).toBe(401)
      const data = await response.json()
      expect(data).toHaveProperty("message")
    })
  })

  describe("POST /auth/verify-token", () => {
    it("有効なJWTトークンを検証する", async () => {
      // まず認証コードを生成してトークンを取得
      await testClient.auth["request-code"].$post()

      const authCodes = await db.select().from(schema.authCodes)
      const code = authCodes[0].code

      const verifyCodeResponse = await testClient.auth["verify-code"].$post({
        json: { code },
      })

      const { token } = await verifyCodeResponse.json()

      // トークンを検証
      const response = await testClient.auth["verify-token"].$post({
        json: { token },
      })

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data).toHaveProperty("valid", true)
    })

    it("無効なJWTトークンでエラーを返す", async () => {
      const response = await testClient.auth["verify-token"].$post({
        json: { token: "invalid.token.here" },
      })

      expect(response.status).toBe(401)
      const data = await response.json()
      expect(data).toHaveProperty("message")
    })

    it("トークンが提供されない場合にエラーを返す", async () => {
      const response = await testClient.auth["verify-token"].$post({
        json: { token: "" },
      })

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data).toHaveProperty("message")
    })
  })

  describe("POST /admin/auth/cleanup-codes", () => {
    it("期限切れの認証コードを削除する（JWT認証が必要）", async () => {
      // 24時間以上前に期限切れになった認証コード
      await db.insert(schema.authCodes).values({
        code: "OLDCODE1",
        isUsed: false,
        expiresAt: new Date(Date.now() - 25 * 60 * 60 * 1000), // 25時間前
      })

      // 24時間以内に期限切れになった認証コード
      await db.insert(schema.authCodes).values({
        code: "NEWCODE1",
        isUsed: false,
        expiresAt: new Date(Date.now() - 23 * 60 * 60 * 1000), // 23時間前
      })

      // 有効な認証コードを取得（JWT認証用）
      await testClient.auth["request-code"].$post()
      const authCodes = await db.select().from(schema.authCodes)
      const validCodeEntry = authCodes.find((c) =>
        c.code.startsWith("OLDCODE") || c.code.startsWith("NEWCODE")
          ? false
          : true,
      )

      if (!validCodeEntry) {
        throw new Error("Valid code not found")
      }

      const verifyCodeResponse = await testClient.auth["verify-code"].$post({
        json: { code: validCodeEntry.code },
      })

      const { token } = await verifyCodeResponse.json()

      // クリーンアップを実行
      const response = await testClient.admin.auth["cleanup-codes"].$post({
        header: {
          Authorization: `Bearer ${token}`,
        },
      })

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.deletedCount).toBe(1) // 25時間前のもののみ削除される

      // データベースを確認
      const remainingCodes = await db.select().from(schema.authCodes)
      expect(remainingCodes.length).toBe(2) // 23時間前のものと使用済みのもの
      expect(remainingCodes.find((c) => c.code === "OLDCODE1")).toBeUndefined()
      expect(remainingCodes.find((c) => c.code === "NEWCODE1")).toBeTruthy()
    })

    it("JWT認証なしではアクセスできない", async () => {
      const response = await testClient.admin.auth["cleanup-codes"].$post()

      expect(response.status).toBe(401)
    })
  })
})
