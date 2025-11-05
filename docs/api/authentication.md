# 認証

このドキュメントでは、管理画面の認証システムについて説明します。

## 概要

管理画面では、**Discord Webhook + JWT認証**による簡易認証システムを採用しています。

### 特徴
- 8桁の英数字（大文字）の認証コード
- 認証コードの有効期限: 15分
- JWTトークンの有効期限: 7日間
- Discord Webhookで認証コードを送信
- localStorageでJWTトークンを管理

---

## 認証フロー

```
1. ユーザーが管理画面にアクセス
   ↓
2. Discord Webhookで8桁の認証コードを送信
   ↓
3. ユーザーが認証コードを入力
   ↓
4. バックエンドがJWTトークン（7日間有効）を発行
   ↓
5. 以降のAPI呼び出しにJWTトークンを使用
```

---

## エンドポイント

### POST /auth/request-code
認証コードを生成し、Discord Webhookで送信します（未保護）。

**リクエストボディ**: なし

**処理内容**:
1. 8桁の英数字（大文字）の認証コードを生成
2. 認証コードをDBに保存（有効期限: 15分）
3. Discord Webhookで認証コードを送信

**レスポンス**:
```json
{
  "message": "認証コードをDiscordに送信しました"
}
```

**実装ファイル**: `backend/src/routes/auth/request-code.ts`

---

### POST /auth/verify-code
認証コードを検証し、JWTトークンを発行します（未保護）。

**リクエストボディ**:
```json
{
  "code": "ABC12345" // 8桁の認証コード
}
```

**処理内容**:
1. 認証コードをDBから検索
2. 有効期限（15分）と使用済みフラグを確認
3. JWTトークン（7日間有効）を発行
4. 認証コードを使用済みにマーク

**レスポンス**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 604800 // 7日間（秒）
}
```

**エラーレスポンス**:
- `400 Bad Request`: 認証コードが無効、期限切れ、または使用済み
- `404 Not Found`: 認証コードが見つからない

**実装ファイル**: `backend/src/routes/auth/verify-code.ts`

---

### POST /auth/verify-token
JWTトークンを検証します（未保護）。

**リクエストボディ**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**処理内容**:
1. JWTトークンの署名を検証
2. 有効期限を確認

**レスポンス**:
```json
{
  "valid": true
}
```

**エラーレスポンス**:
- `401 Unauthorized`: トークンが無効または期限切れ

**実装ファイル**: `backend/src/routes/auth/verify-token.ts`

---

### POST /admin/auth/cleanup-codes
期限切れの認証コードを削除します（認証必要）。

**リクエストボディ**: なし

**処理内容**:
- 15分以上経過した認証コードをDBから削除

**レスポンス**:
```json
{
  "deleted": 5 // 削除された認証コードの数
}
```

**実装ファイル**: `backend/src/routes/auth/cleanup-codes.ts`

---

## 環境変数

### 開発環境

`backend/.dev.vars`に以下を設定:

```bash
JWT_SECRET=your_jwt_secret_key_at_least_64_characters_long
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/your_webhook_url
```

### 本番環境

Cloudflare Workers Secretsとして設定:

```bash
cd backend
wrangler secret put JWT_SECRET
wrangler secret put DISCORD_WEBHOOK_URL
```

---

## JWT認証ミドルウェア

`/admin/*`エンドポイントはJWT認証で保護されています。

### 実装

**ファイル**: `backend/src/middleware/jwtAuth.ts`

**動作**:
1. `Authorization: Bearer <token>`ヘッダーからトークンを抽出
2. JWTトークンの署名を検証
3. 有効期限を確認
4. 検証成功時は次のミドルウェアに進む
5. 検証失敗時は`401 Unauthorized`を返す

**適用エンドポイント**:
- `POST /admin/cards`
- `PUT /admin/cards/:id`
- `DELETE /admin/cards/:id`
- `GET /admin/stats`
- `GET /admin/logs`
- `POST /admin/logs`
- `GET /admin/rooms`
- `GET /admin/rooms/:roomId`
- `POST /admin/rooms/stop-matching`
- `DELETE /admin/rooms/:roomId`
- `POST /admin/auth/cleanup-codes`

---

## フロントエンド実装

### AuthGateコンポーネント

**ファイル**: `admin/src/components/AuthGate.tsx`

**機能**:
- localStorageからJWTトークンを読み込み
- トークンの有効性を確認
- 未認証の場合は認証フォームを表示
- 認証済みの場合は子コンポーネントを表示

**フロー**:
1. 認証コードをリクエスト（`POST /auth/request-code`）
2. ユーザーが認証コードを入力
3. 認証コードを検証（`POST /auth/verify-code`）
4. JWTトークンをlocalStorageに保存
5. 認証済み状態に遷移

---

### API クライアント

**ファイル**: `admin/src/lib/client.ts`

**機能**:
- localStorageからJWTトークンを読み込み
- すべてのAPI呼び出しに`Authorization: Bearer <token>`ヘッダーを自動付与

**実装例**:
```typescript
import { hc } from "hono/client"
import type { AppType } from "../../../backend/src"

const token = localStorage.getItem("admin_token")

export const client = hc<AppType>(API_BASE_URL, {
  headers: token ? { Authorization: `Bearer ${token}` } : {},
})
```

---

## データベーススキーマ

### authCodes（認証コード）

**テーブル**: `auth_codes`

**カラム**:
| カラム名 | 型 | 説明 |
|---------|-----|------|
| id | INTEGER | プライマリキー |
| code | TEXT | 8桁の英数字（大文字） |
| isUsed | BOOLEAN | 使用済みフラグ |
| expiresAt | TIMESTAMP | 有効期限（15分） |
| usedAt | TIMESTAMP | 使用日時 |
| createdAt | TIMESTAMP | 作成日時 |

**実装ファイル**: `backend/src/db/schema.ts`

---

## セキュリティ考慮事項

### 認証コード生成

**実装ファイル**: `backend/src/lib/auth-code.ts`

**特徴**:
- 混同しやすい文字を除外（0, O, 1, I, L）
- `crypto.getRandomValues()`によるセキュアなランダム生成
- 8桁の英数字（大文字）

### JWT署名

- **アルゴリズム**: HS256
- **シークレットキー**: 64文字以上を推奨
- **有効期限**: 7日間

### CORS

- **本番環境**: 適切なオリジンを設定
- **開発環境**: `*`を許可（開発のみ）

### バリデーション

- フロントエンドとバックエンド両方でバリデーション
- Zodスキーマによる型安全なバリデーション

**実装ファイル**: `backend/src/schemas/auth.ts`

---

## トラブルシューティング

### Discord Webhookにメッセージが届かない

**解決方法**:
- `backend/.dev.vars`の`DISCORD_WEBHOOK_URL`が正しく設定されているか確認
- Discord WebhookのURLが有効か確認
- バックエンドのログでエラーメッセージを確認

### JWTトークンが無効

**解決方法**:
- `backend/.dev.vars`の`JWT_SECRET`が設定されているか確認
- トークンの有効期限（7日間）を確認
- localStorageをクリアして再度認証

```javascript
// ブラウザのコンソールで実行
localStorage.clear()
```

### 認証コードが期限切れ

**解決方法**:
- 15分以内に認証コードを入力
- 期限切れの場合は、新しい認証コードをリクエスト

---

## 関連ドキュメント

- [APIエンドポイント](./endpoints.md)
- [実装パターン集](../guides/implementation-patterns.md#9-認証実装discord-webhook--jwt)
- [トラブルシューティング](../guides/troubleshooting.md#7-認証関連のエラー)
