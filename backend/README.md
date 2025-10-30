# Policy Detective - Backend

政策探偵ゲームのバックエンドAPI（Hono + Cloudflare D1 + Drizzle ORM）

## 技術スタック

- **Hono**: 軽量・高速なWebフレームワーク
- **Cloudflare D1**: SQLiteベースのサーバーレスデータベース
- **Drizzle ORM**: TypeScript型安全なORM
- **Wrangler**: Cloudflare Workers開発CLI

## セットアップ

### 1. 依存関係のインストール

```bash
bun install
```

### 2. D1データベースの作成（初回のみ）

```bash
bunx wrangler d1 create policy-detective-db
```

出力された設定を`wrangler.jsonc`の`d1_databases`に追加します（既に設定済み）。

### 3. マイグレーションの適用

```bash
# ローカル環境
bun run db:migrate:local

# 本番環境
bun run db:migrate:prod
```

## 開発

### 開発サーバーの起動

```bash
bun run dev
```

デフォルトでは`http://localhost:8787`で起動します。

### データベース操作

#### スキーマの変更

1. `src/db/schema.ts`でスキーマを変更
2. マイグレーションを生成：
   ```bash
   bun run db:generate
   ```
3. マイグレーションを適用：
   ```bash
   bun run db:migrate:local
   ```

#### Drizzle Studioでデータベースを確認

```bash
bun run db:studio
```

> **注意**: 事前に`bun run dev`を一度実行してローカルデータベースを初期化する必要があります。

### 型定義の更新

Cloudflareのバインディング型定義を更新：

```bash
bun run cf-typegen
```

## APIエンドポイント

### 基本

- `GET /` - APIバージョン情報
- `GET /health` - ヘルスチェック

### カード管理

- `GET /cards` - カード一覧取得
- `POST /cards` - 新規カード作成
  ```json
  {
    "title": "タイトル",
    "description": "サンプル政策",
    "imageUrl": "https://example.com/image.png" // オプション
  }
  ```

### ルーム管理

- `GET /rooms` - ルーム一覧取得

## データベーススキーマ

### cards（カード情報）
- ゲームで使用する政策カードを管理
- 管理画面から追加・編集・削除可能

### rooms（ゲームルーム）
- プレイヤーが集まるゲームルーム
- 公開/パスワード保護の設定

### games（ゲーム記録）
- 各ゲームの詳細情報と結果
- 勝敗、質問履歴などを記録

### questions（質問・回答履歴）
- ゲーム中の質問と政治家の回答
- 回答は4段階（はい、多分そう、多分違う、いいえ）

### playerSessions（プレイヤーセッション）
- WebSocket接続中のプレイヤー情報
- 役割（政治家/探偵/観戦者）を管理

### adminLogs（管理ログ）
- 管理画面のアクセスログ
- すべての操作履歴を記録

## デプロイ

```bash
bun run deploy
```

本番環境（`api.policy-detective.starry-night.dev`）にデプロイされます。

## 環境

### 開発環境
- ローカルのSQLiteデータベース（`.wrangler/state/v3/d1/`）
- Miniflareによるエミュレーション

### 本番環境
- Cloudflare D1データベース
- Cloudflare Workersで実行

## スクリプト

| コマンド                   | 説明                               |
| -------------------------- | ---------------------------------- |
| `bun run dev`              | 開発サーバー起動                   |
| `bun run deploy`           | 本番環境にデプロイ                 |
| `bun run cf-typegen`       | TypeScript型定義生成               |
| `bun run db:generate`      | マイグレーション生成               |
| `bun run db:migrate:local` | ローカルDBにマイグレーション適用   |
| `bun run db:migrate:prod`  | 本番DBにマイグレーション適用       |
| `bun run db:studio`        | Drizzle Studioでデータベースを確認 |

## トラブルシューティング

### ローカルデータベースが見つからない

```bash
# 開発サーバーを起動してデータベースを初期化
bun run dev
# 別のターミナルで
bun run db:migrate:local
```

### マイグレーションエラー

```bash
# マイグレーションファイルを確認
ls drizzle/migrations/

# 必要に応じて再生成
bun run db:generate
```

### 型エラー

```bash
# バインディング型定義を再生成
bun run cf-typegen
```
