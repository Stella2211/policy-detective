# テスト哲学とパターン

このドキュメントでは、プロジェクトのテスト哲学と推奨されるテストパターンを説明します。

## テスト哲学

このプロジェクトでは、**副作用の少ないテストのみを作成する**という原則を採用しています。

### 基本原則

1. **開発環境に永続的な影響を与えない**
2. **テストごとに独立した環境を確保**
3. **外部サービスへの実際のリクエストを避ける**
4. **保守コストが高すぎるテストは削除**

---

## 禁止されている操作

### ❌ 開発用DBの完全リセットや削除

**問題**: 開発中のデータがすべて失われる

**悪い例**:
```typescript
beforeAll(async () => {
  await resetDatabase() // 開発環境に影響を与える可能性
})
```

**良い例**:
```typescript
beforeEach(async () => {
  const db = drizzle(env.policy_detective_db, { schema })
  await db.delete(schema.cards) // テーブルのデータのみ削除
})
```

---

### ❌ 開発用ストレージ（R2バケットなど）の削除

**問題**: 画像などのアセットが失われる

**解決策**: テスト環境とストレージを分離（現状、R2の分離が困難なため、複雑なテストは削除済み）

---

### ❌ 開発環境に永続的な影響を与える操作

**問題**: テスト実行後、開発環境が壊れる

**良い例**:
- 各テストの`beforeEach`でデータを削除
- テスト実行後は自動的にクリーンアップ

---

### ❌ 外部サービスへの実際のリクエスト

**問題**: 外部サービスの制限やコストが発生

**例**: Discord Webhook、Gemini API

**解決策**:
- テスト用の環境変数やモックで外部サービスをスキップ
- 認証テスト用のヘルパー関数を使用

---

## 推奨されるテストパターン

### ✅ 各テストでデータをクリーンアップ

```typescript
import { beforeEach, describe, expect, it } from "vitest"
import { drizzle } from "drizzle-orm/d1"
import { SELF } from "cloudflare:test"
import * as schema from "../db/schema"

describe("Cards API", () => {
  beforeEach(async () => {
    const env = (await SELF.fetch("http://localhost")).env
    const db = drizzle(env.policy_detective_db, { schema })
    await db.delete(schema.cards) // テーブルのデータのみ削除
  })

  it("should return all cards", async () => {
    const response = await SELF.fetch("http://localhost/cards")
    expect(response.status).toBe(200)
    // ... アサーション
  })
})
```

---

### ✅ テスト用の環境変数やモックで外部サービスをスキップ

```typescript
// テスト用のモック関数
vi.mock("../lib/auth-code", () => ({
  sendDiscordWebhook: vi.fn(), // Discord Webhookをモック
}))
```

---

### ✅ テスト実行後は自動的にクリーンアップ

```typescript
afterEach(async () => {
  // 必要に応じてクリーンアップ
})
```

---

### ✅ テストごとに独立した環境を確保

```typescript
describe("Game flow", () => {
  it("should create a game", async () => {
    // このテストは他のテストに影響しない
  })

  it("should finish a game", async () => {
    // このテストも独立している
  })
})
```

---

## 認証テストの実装パターン

管理者APIのテストでは、JWT認証が必要です。以下のヘルパー関数を使用してください。

### テストヘルパー

**ファイル**: `backend/src/test-helpers.ts`

```typescript
import { hc } from "hono/client"
import { drizzle } from "drizzle-orm/d1"
import type { AppType } from "./index"
import * as schema from "./db/schema"

/**
 * 有効なJWTトークンを取得
 */
export async function getValidTestToken(): Promise<string> {
  const testClient = hc<AppType>("http://localhost:8787")

  // 認証コードをリクエスト
  const requestResponse = await testClient.auth["request-code"].$post()

  // DBから認証コードを取得
  const db = drizzle(env.policy_detective_db, { schema })
  const authCodes = await db.select().from(schema.authCodes)
  const code = authCodes[0].code

  // 認証コードを検証してトークンを取得
  const verifyResponse = await testClient.auth["verify-code"].$post({
    json: { code },
  })
  const data = await verifyResponse.json()

  return data.token
}

/**
 * 認証付きクライアントを作成
 */
export function createAuthClient(token: string) {
  return hc<AppType>("http://localhost:8787", {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      headers.set("Authorization", `Bearer ${token}`)
      return SELF.fetch(input, { ...init, headers })
    },
  })
}
```

### 使用例

```typescript
import { describe, it, expect, beforeEach } from "vitest"
import { getValidTestToken, createAuthClient } from "../test-helpers"

describe("Admin Cards API", () => {
  let authClient: ReturnType<typeof createAuthClient>

  beforeEach(async () => {
    // 認証トークンを取得
    const token = await getValidTestToken()
    authClient = createAuthClient(token)

    // データをクリーンアップ
    const db = drizzle(env.policy_detective_db, { schema })
    await db.delete(schema.cards)
  })

  it("should create a card", async () => {
    const response = await authClient.admin.cards.$post({
      json: {
        title: "Test Card",
        description: "Test Description",
      },
    })

    expect(response.status).toBe(201)
  })
})
```

---

## テストの削除基準

以下のような特徴を持つテストは削除すべきです：

1. **実装が過度に複雑で保守コストが高い**
   - テストの保守に多くの時間がかかる
   - テストの価値が保守コストを下回る

2. **外部サービスへの依存が強い**
   - Discord Webhook、Gemini API、R2ストレージなど
   - モック化が困難

3. **テスト環境の分離が困難**
   - R2ストレージの分離が困難（現状）
   - 開発環境に副作用を与えるリスクがある

4. **開発環境に副作用を与えるリスクがある**
   - データベース全体のリセット
   - ストレージの削除

5. **テストの価値が低い**
   - ほぼ同じテストが他にある
   - 実装の変更に強く依存している

---

## テスト環境

### 共通ツール

- **Vitest v3.0.5**: モダンで高速なテストフレームワーク
- **@cloudflare/vitest-pool-workers**: Cloudflare Workers環境でのテスト実行（backend/images）
- **@testing-library/react**: Reactコンポーネントのテスト（frontend/admin）
- **@testing-library/jest-dom**: DOMマッチャー（frontend/admin）
- **jsdom**: ブラウザ環境のエミュレート（frontend/admin）

### テストファイルの配置

- テストファイルは実装ファイルと同じディレクトリに配置
- 命名規則: `*.test.ts` または `*.test.tsx`
- 例: `src/routes/cards.ts` → `src/routes/cards.test.ts`

---

## 実装済みのテスト

### バックエンド

**ファイル**: `backend/src/routes/cards.test.ts`

**内容**: カードAPI（CRUD、8テスト）

**カバレッジ**: 8/8 (100%)

### フロントエンド

**ファイル**:
- `frontend/src/components/game/QuestionDialog.test.tsx` - 質問ダイアログコンポーネント
- `frontend/src/lib/utils.test.ts` - ユーティリティ関数

**カバレッジ**: 15/15 (100%)

### 画像サービス

**注**: R2ストレージの分離が困難なため、複雑なテストは削除済み

---

## テストの実行

### バックエンド

```bash
cd backend && bun run test        # 一度実行
cd backend && bun run test:watch  # watchモード
```

### フロントエンド

```bash
cd frontend && bun run test
cd frontend && bun run test:watch
```

### 管理画面

```bash
cd admin && bun run test
cd admin && bun run test:watch
```

---

## まとめ

- **副作用の少ないテストのみを作成**
- **開発環境に影響を与えない**
- **外部サービスへの実際のリクエストを避ける**
- **保守コストが高すぎるテストは削除**

これらの原則に従うことで、安全かつ効率的なテストを実現します。

---

## 関連ドキュメント

- [開発ワークフロー](../guides/workflow.md#4-テストの作成推奨)
- [トラブルシューティング](../guides/troubleshooting.md)
- [アーキテクチャ概要](../architecture/overview.md#テスト環境)
