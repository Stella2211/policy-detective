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

### 2. 依存関係のインストール

```bash
bun install
```

### 3. 開発サーバーの起動

```bash
bun run dev
```

サーバーが `http://localhost:3002` で起動します。

## 📡 APIエンドポイント

### POST /upload

画像をR2にアップロードし、ファイルキーを返します。

**リクエスト**:
- Content-Type: `multipart/form-data`
- フィールド名: `file`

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

### 本番環境へのデプロイ

```bash
bunx wrangler deploy
```

本番環境URL: `https://images.policy-detective.starry-night.dev`

## 🔒 セキュリティ

- CORS設定済み（すべてのオリジンを許可）
- ファイルサイズ制限（5MB）
- 画像形式チェック
- ユニークなファイルキー生成でファイル名の衝突を防止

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
const formData = new FormData()
formData.append("file", file)

const response = await fetch("http://localhost:3002/upload", {
  method: "POST",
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
