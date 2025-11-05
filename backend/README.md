# Policy Detective - Backend

政策探偵ゲームのバックエンドAPI（Hono + Cloudflare D1 + Drizzle ORM）

## 📚 概要

このバックエンドは、Cloudflare Workers上で動作するサーバーレスAPIです。

### 主要技術

- **Hono**: 軽量で高速なWebフレームワーク
- **Cloudflare D1**: SQLiteベースのサーバーレスデータベース
- **Cloudflare Durable Objects**: WebSocketによるリアルタイム通信
- **Drizzle ORM**: TypeScript型安全なORM
- **Zod + @hono/zod-validator**: 入力値バリデーション
- **Google Gemini 2.0 Flash API**: AI対戦機能
- **Vercel AI SDK**: 構造化出力によるAI応答生成

詳細は[アーキテクチャ概要](../docs/architecture/overview.md)を参照してください。

## 🛠️ セットアップ

### 1. 依存関係をインストール

```bash
cd backend
bun install
```

### 2. データベースを作成（初回のみ）

```bash
# D1データベースを作成
bunx wrangler d1 create policy-detective-db

# 出力された設定をwrangler.jsoncに追加（既に設定済み）
```

### 3. マイグレーションを適用

```bash
# ローカル環境
bun run db:migrate:local

# 本番環境
bun run db:migrate:prod
```

### 4. 環境変数を設定

管理画面とAI対戦機能を使用する場合、環境変数が必要です。

```bash
# .dev.vars ファイルを作成
cat > .dev.vars << EOL
# 管理画面用（オプション）
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN
JWT_SECRET=your-secure-random-string-here

# AI対戦機能用（オプション）
GEMINI_API_KEY=your-gemini-api-key-here
EOL
```

**取得方法**:
- **Discord Webhook URL**: Discordサーバーの設定 → 連携サービス → ウェブフック → 新しいウェブフック
- **JWT_SECRET**: `openssl rand -base64 32`で生成
- **Gemini API Key**: [Google AI Studio](https://aistudio.google.com/apikey)

## 🚀 開発

### 開発サーバーを起動

```bash
bun run dev
```

デフォルトでは`http://localhost:8787`で起動します。

### データベース操作

```bash
# スキーマ変更後、マイグレーションを生成
bun run db:generate

# ローカル環境に適用
bun run db:migrate:local

# Drizzle Studioでデータベースを確認
bun run db:studio
```

詳細は[マイグレーション手順](../docs/database/migrations.md)を参照してください。

### 型定義の更新

```bash
# Cloudflareバインディング型定義を再生成
bun run cf-typegen
```

## 📋 主要なコマンド

| コマンド | 説明 |
|---------|------|
| `bun run dev` | 開発サーバー起動 |
| `bun run deploy` | 本番環境にデプロイ |
| `bun run check` | TypeScript型チェック |
| `bun run test` | テスト実行 |
| `bun run test:watch` | テスト（watchモード） |
| `bun run cf-typegen` | TypeScript型定義生成 |
| `bun run db:generate` | マイグレーション生成 |
| `bun run db:migrate:local` | ローカルDBにマイグレーション適用 |
| `bun run db:migrate:prod` | 本番DBにマイグレーション適用 |
| `bun run db:studio` | Drizzle Studioでデータベースを確認 |

## 📚 ドキュメント

詳細な情報は以下のドキュメントを参照してください：

### API仕様

- **[APIエンドポイント](../docs/api/endpoints.md)** - 全エンドポイントのリファレンス
- **[WebSocketプロトコル](../docs/api/websocket-protocol.md)** - WebSocket通信仕様
- **[認証](../docs/api/authentication.md)** - Discord Webhook + JWT認証

### データベース

- **[データベーススキーマ](../docs/database/schema.md)** - テーブル定義とER図
- **[マイグレーション手順](../docs/database/migrations.md)** - DB変更の手順

### 開発ガイド

- **[開発ワークフロー](../docs/guides/workflow.md)** - 開発の進め方
- **[実装パターン集](../docs/guides/implementation-patterns.md)** - 推奨される実装パターン
- **[トラブルシューティング](../docs/guides/troubleshooting.md)** - よくある問題と解決方法

### テスト

- **[テスト哲学とパターン](../docs/testing/philosophy.md)** - テストの原則と実装方法

## 🌐 デプロイ

### 手動デプロイ

```bash
# Wranglerにログイン（初回のみ）
bunx wrangler login

# 環境変数を設定（本番環境）
bunx wrangler secret put DISCORD_WEBHOOK_URL
bunx wrangler secret put JWT_SECRET
bunx wrangler secret put GEMINI_API_KEY  # AI対戦機能を使用する場合

# マイグレーションを本番環境に適用
bun run db:migrate:prod

# デプロイ実行
bun run deploy
```

### 自動デプロイ（GitHub Actions）

`main`ブランチへのプッシュ時、`backend/`ディレクトリに変更があると自動的にデプロイされます。

**必要な設定**:
- GitHubリポジトリのSecretsに`CLOUDFLARE_API_TOKEN`と`CLOUDFLARE_ACCOUNT_ID`を設定

詳細は[デプロイメントガイド](../docs/guides/deployment.md)を参照してください。

本番環境: `api.policy-detective.starry-night.dev`

## 🏗️ アーキテクチャ

### リファクタリング済み構造（2025-11-04）

バックエンドは以下の原則に従って完全にリファクタリングされています：

- **1ファイル1エンドポイント**: 各エンドポイントが独立したファイル（平均30行）
- **共通ライブラリ**: `lib/`ディレクトリに共通ロジックを集約
- **完全な型安全性**: `as`や`any`を一切使用せず、完全な型推論を実現
- **DRY原則**: 重複コードを完全に排除

詳細は[実装パターン集](../docs/guides/implementation-patterns.md#1-データベーススキーマ定義)を参照してください。

## 🔧 トラブルシューティング

よくある問題と解決方法は[トラブルシューティング](../docs/guides/troubleshooting.md)を参照してください。

### クイックリファレンス

```bash
# ローカルデータベースが見つからない
bun run dev  # 開発サーバーを起動してDBを初期化

# マイグレーションエラー
bun run db:generate  # マイグレーションを再生成

# 型エラー
bun run cf-typegen  # 型定義を再生成

# WebSocket接続エラー
bun run dev  # 開発サーバーが正常に起動しているか確認
```
