# 政策探偵（Policy Detective）

カードゲーム「政策探偵」のオンライン版です。プレイヤーが「探偵」と「政治家」に分かれ、政治家役が決めたカードを探偵役が3回の質問で当てるゲームです。

## 🎮 ゲーム概要

- **プレイ人数**:
  - **AI対戦**: 1人でプレイ可能（探偵 vs AI政治家、または政治家 vs AI探偵）
  - **オンラインマッチ**: 2人以上（政治家役1人 + 探偵役1人以上）
- **ゲームの流れ**:
  1. 役職選択（政治家 or 探偵）
  2. マッチング（または部屋作成）
  3. カード選択（政治家役）
  4. 質問タイム（探偵役が3回質問）
  5. 推理（探偵役がカードを当てる）
  6. 結果表示

## 🚀 技術スタック

このプロジェクトは、TanStack Start、Hono、Cloudflare D1、Drizzle ORMを使用したフルスタックWebアプリケーションです。

### 主要な技術

- **フロントエンド**: TanStack Start、React 19、Tailwind CSS v4、shadcn/ui
- **バックエンド**: Hono、Cloudflare Workers、D1（SQLite）、Drizzle ORM
- **管理画面**: フロントエンドと同じスタック + Discord Webhook認証
- **画像ホスティング**: Cloudflare R2、Hono
- **AI対戦**: Google Gemini 2.5 Flash API、Vercel AI SDK
- **リアルタイム通信**: WebSocket（Durable Objects）
- **開発ツール**: Bun、TypeScript、Biome、Vitest

詳細は[アーキテクチャ概要](./docs/architecture/overview.md)を参照してください。

## 📋 前提条件

- [Bun](https://bun.sh) がインストールされていること

## 🛠️ クイックスタート

### 1. 依存関係をインストール

```bash
bun install
```

### 2. データベースを初期化

```bash
cd backend

# D1データベースを作成（初回のみ）
bunx wrangler d1 create policy-detective-db

# マイグレーションを適用
bun run db:migrate:local
```

### 3. 環境変数を設定

管理画面とAI対戦機能を使用する場合は環境変数が必要です。

```bash
# backend/.dev.vars ファイルを作成
cd backend
cat > .dev.vars << EOL
# 管理画面用（オプション）
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN
JWT_SECRET=your-secure-random-string-here

# AI対戦機能用（オプション）
GEMINI_API_KEY=your-gemini-api-key-here
EOL
```

### 4. 開発サーバーを起動

```bash
bun run dev
```

以下のサーバーが起動します：
- フロントエンド: http://localhost:3000
- バックエンド: http://localhost:8787
- 管理画面: http://localhost:30000
- 画像サーバー: http://localhost:18787

## 📁 プロジェクト構造

```
.
├── frontend/               # 一般ユーザー用フロントエンド
├── admin/                 # 管理画面
├── backend/               # バックエンドAPI
├── images/                # 画像ホスティングサーバー
└── docs/                  # ドキュメント
```

詳細は[サービス詳細](./docs/architecture/services.md)を参照してください。

## 📚 ドキュメント

プロジェクトの詳細なドキュメントは`docs/`ディレクトリにあります。

### 主要ドキュメント

- **[ドキュメント索引](./docs/README.md)** - すべてのドキュメントへのリンク
- **[アーキテクチャ概要](./docs/architecture/overview.md)** - システム構成とモノレポ管理
- **[開発ワークフロー](./docs/guides/workflow.md)** - 開発の進め方と手順
- **[実装パターン集](./docs/guides/implementation-patterns.md)** - 推奨される実装パターン
- **[コーディング規約](./docs/guides/coding-conventions.md)** - コーディング標準
- **[トラブルシューティング](./docs/guides/troubleshooting.md)** - よくある問題と解決方法

### API・データベース

- **[APIエンドポイント](./docs/api/endpoints.md)** - 全エンドポイントのリファレンス
- **[WebSocketプロトコル](./docs/api/websocket-protocol.md)** - WebSocket通信仕様
- **[認証](./docs/api/authentication.md)** - Discord Webhook + JWT認証
- **[データベーススキーマ](./docs/database/schema.md)** - テーブル定義とER図
- **[マイグレーション手順](./docs/database/migrations.md)** - DB変更の手順

### テスト

- **[テスト哲学とパターン](./docs/testing/philosophy.md)** - テストの原則と実装方法

### サービス別README

各サービスの詳細なセットアップとデプロイ手順は、各ディレクトリのREADME.mdを参照してください：

- [frontend/README.md](./frontend/README.md) - フロントエンド
- [backend/README.md](./backend/README.md) - バックエンド
- [admin/README.md](./admin/README.md) - 管理画面
- [images/README.md](./images/README.md) - 画像サービス

## 📝 主要なコマンド

### 開発

```bash
bun run dev              # 全サービスを起動
bun run check            # 全サービスの型チェック
bun run test             # 全サービスのテスト実行
bun run format           # コードフォーマット
bun run sync-docs        # CLAUDE.md と AGENTS.md を同期
```

### Git Hooks（自動化）

このプロジェクトでは、**Husky**と**lint-staged**を使用して、コミット前に自動的に品質チェックを実行します。

**コミット前に自動実行される処理**:
1. **ドキュメント同期** - CLAUDE.md と AGENTS.md を自動的に同期（最新の方で古い方を上書き）
2. **フォーマット** - 変更されたファイルを自動フォーマット
3. **テスト** - 全サービスのテスト実行

**セットアップ**:
```bash
bun install  # 依存関係インストール時に自動的にHuskyがセットアップされます
```

**注意**: コミット前チェックで問題が見つかった場合、コミットは失敗します。問題を修正してから再度コミットしてください。

### データベース

```bash
cd backend
bun run db:generate      # マイグレーション生成
bun run db:migrate:local # ローカル環境に適用
bun run db:studio        # Drizzle Studioで確認
```

### デプロイ

**手動デプロイ**:
```bash
# 各サービスのデプロイ
cd backend && bun run deploy
cd frontend && bun run deploy
cd admin && bun run deploy
cd images && bun run deploy
```

**自動デプロイ（GitHub Actions）**:
- `main`ブランチへのプッシュ時に自動実行
- 各サービスのディレクトリに変更があった場合のみデプロイ

詳細は[デプロイメントガイド](./docs/guides/deployment.md)と[開発ワークフロー](./docs/guides/workflow.md)を参照してください。

## 🔧 AIアシスタント向けガイド

AIアシスタントがこのプロジェクトで作業する際の重要な情報は、[CLAUDE.md](./CLAUDE.md)にまとめられています。

## 📄 ライセンス

MIT
