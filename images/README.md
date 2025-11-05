# Images Service

政策探偵プロジェクトの画像ホスティングサービス。Cloudflare R2を使用してカード画像を保存・配信します。

## 🎯 概要

- **Cloudflare R2**: オブジェクトストレージ（画像保存）
- **Hono**: 軽量なAPIサーバー
- **nanoid**: ユニークなファイルキー生成
- **ポート**: 3002（開発環境）

## 📋 機能

### 画像アップロード
- ドラッグ&ドロップまたはファイル選択で画像をアップロード
- サポート形式: PNG, JPG, WEBP, GIF
- 最大ファイルサイズ: 5MB
- ユニークなファイルキー生成（`cards/{nanoid}.{extension}`）

### 画像配信
- R2から画像を取得して配信
- キャッシュヘッダー設定（`max-age=31536000, immutable`）
- ETag対応

## 🔧 セットアップ

### 1. R2バケットの作成

```bash
bunx wrangler r2 bucket create policy-detective-card-images
```

### 2. 環境変数の設定

`.dev.vars.example`をコピーして`.dev.vars`を作成し、JWT_SECRETを設定します。

```bash
cp .dev.vars.example .dev.vars
```

`.dev.vars`を編集して、backendと同じJWT_SECRETを設定してください：

```bash
JWT_SECRET=your_jwt_secret_key_at_least_64_characters_long
```

### 3. 依存関係のインストール

```bash
bun install
```

### 4. 開発サーバーの起動

```bash
bun run dev
```

サーバーが `http://localhost:3002` で起動します。

## 📡 APIエンドポイント

### POST /upload

画像をR2にアップロードし、ファイルキーを返します。

**認証**: JWT認証が必要です。Authorizationヘッダーに有効なトークンを含める必要があります。

**リクエスト**:
- Content-Type: `multipart/form-data`
- フィールド名: `file`
- Authorization: `Bearer {JWT_TOKEN}`

**バリデーション**:
- 最大ファイルサイズ: 5MB
- 許可形式: `image/jpeg`, `image/png`, `image/webp`, `image/gif`

**レスポンス**:
```json
{
  "key": "cards/abc123xyz789.jpg"
}
```

**エラーレスポンス**:
```json
{
  "error": "ファイルサイズが大きすぎます（最大5MB）"
}
```

```json
{
  "message": "認証が必要です: Authorizationヘッダーが見つかりません"
}
```

```json
{
  "message": "無効または期限切れのトークンです"
}
```

### GET /:key

ファイルキーを使って画像を取得します。

**例**:
```
GET /cards/abc123xyz789.jpg
```

**レスポンス**:
- 画像ファイル（バイナリ）
- Content-Type: 画像の形式に応じた値
- Cache-Control: `public, max-age=31536000, immutable`
- ETag: R2が生成したETag

**エラーレスポンス**:
```json
{
  "error": "画像が見つかりません"
}
```

## 🚀 デプロイ

### 手動デプロイ

デプロイ前に、本番環境のシークレットを設定する必要があります：

```bash
bunx wrangler secret put JWT_SECRET
```

プロンプトが表示されたら、backendと同じJWT_SECRETの値を入力してください。

デプロイコマンド：

```bash
bunx wrangler deploy
```

### 自動デプロイ（GitHub Actions）

`main`ブランチへのプッシュ時、`images/`ディレクトリに変更があると自動的にデプロイされます。

**必要な設定**:
- GitHubリポジトリのSecretsに`CLOUDFLARE_API_TOKEN`と`CLOUDFLARE_ACCOUNT_ID`を設定

詳細は[デプロイメントガイド](../docs/guides/deployment.md)を参照してください。

本番環境URL: `https://images.policy-detective.starry-night.dev`

## 🔒 セキュリティ

- **JWT認証**: アップロードエンドポイントはJWT認証で保護されています
- CORS設定済み（すべてのオリジンを許可）
- ファイルサイズ制限（5MB）
- 画像形式チェック
- ユニークなファイルキー生成でファイル名の衝突を防止

### JWT認証について

`/upload` エンドポイントは、不正な画像アップロードを防ぐため、JWT認証で保護されています。これにより、第三者による巨大なファイルのアップロードやR2使用料の爆増を防止します。

認証トークンは、backendの `/auth/verify-code` エンドポイントで取得できます。詳細は[backend/README.md](../backend/README.md)を参照してください。

## 📦 依存関係

- `hono`: Webフレームワーク
- `nanoid`: ユニークID生成

## 🌐 環境設定

### wrangler.jsonc

```jsonc
{
  "name": "policy-detective-images",
  "main": "src/index.ts",
  "compatibility_date": "2025-10-29",
  "r2_buckets": [
    {
      "binding": "CARD_IMAGES",
      "bucket_name": "policy-detective-card-images"
    }
  ]
}
```

## 💡 使用例

### 管理画面からのアップロード

```typescript
// まずJWTトークンを取得（backendから）
const authResponse = await fetch("http://localhost:8787/auth/verify-code", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ code: "your-auth-code" }),
})
const { token } = await authResponse.json()

// 画像をアップロード
const formData = new FormData()
formData.append("file", file)

const response = await fetch("http://localhost:3002/upload", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
  },
  body: formData,
})

const { key } = await response.json()
// key: "cards/abc123xyz789.jpg"
```

### 画像の表示

```tsx
<img
  src={`http://localhost:3002/${imageKey}`}
  alt="カード画像"
/>
```

## 📚 関連ドキュメント

- [プロジェクトREADME](../README.md)
- [CLAUDE.md](../CLAUDE.md) - 実装パターン
- [Cloudflare R2ドキュメント](https://developers.cloudflare.com/r2/)
