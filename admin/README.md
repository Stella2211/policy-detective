# 政策探偵 - 管理画面

政策探偵ゲームの管理画面です。カード管理、統計情報の確認、アクセスログの閲覧などが行えます。

## 📚 主な機能

### 1. 認証システム
- Discord Webhook経由の簡易認証
- 8桁の英数字コード（15分有効期限）
- JWT トークンによる認証状態管理（7日間有効）

詳細は[認証](../docs/api/authentication.md)を参照してください。

### 2. カード管理
- カードの追加、編集、削除
- 画像のドラッグ&ドロップアップロード（5MB制限、PNG/JPG/WEBP/GIF）
- アクティブ/非アクティブの切り替え

#### 一括アップロード機能
ZIPファイルから複数のカードを一度に追加できます。

**ZIPファイルの構造:**
```
cards.zip
├── cards.json (または cards.csv)
└── images/
    ├── card1.jpg
    ├── card2.jpg
    └── ...
```

詳細は[実装パターン集](../docs/guides/implementation-patterns.md#6-zip一括アップロード実装パターン)を参照してください。

### 3. 統計情報
- アクティブなルーム数
- 総ゲーム数
- 総カード数
- 総アクセスログ数

### 4. ゲーム管理
- 過去のゲーム記録の確認
- ゲーム詳細情報の閲覧（質問・回答履歴など）

### 5. ルーム管理
- 全ルームの一覧表示
- フィルター機能（ステータス、AI対戦、作成日で絞り込み）
  - URLパラメータでフィルター状態を保持（リロードしても維持される）
- マッチング中止機能（WebSocketで解散通知を送信）
- ルーム削除機能（関連データも連鎖削除）

### 6. アクセスログ
- 管理画面の操作ログを記録
- IPアドレス、User-Agent、操作内容などを保存

## 🛠️ セットアップ

### 前提条件
- Bun がインストールされていること
- バックエンド（backend）が起動していること
- 画像サービス（images）が起動していること

### インストール

```bash
cd admin
bun install
```

### 環境変数の設定

管理画面は環境変数の設定が不要です。バックエンド側で以下の環境変数を設定してください：

```bash
# backend/.dev.vars
JWT_SECRET=your_jwt_secret_key_at_least_64_characters_long
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/your_webhook_url
```

詳細は[バックエンドREADME](../backend/README.md)を参照してください。

### 開発サーバーの起動

```bash
bun run dev
```

管理画面は http://localhost:3001 でアクセスできます。

## 📋 主要なコマンド

| コマンド | 説明 |
|---------|------|
| `bun run dev` | 開発サーバー起動 |
| `bun run build` | プロダクションビルド |
| `bun run check` | TypeScript型チェック |
| `bun run test` | テスト実行 |
| `bun run test:watch` | テスト（watchモード） |
| `bun run test:coverage` | カバレッジ付きテスト |

## 🚀 技術スタック

- **TanStack Start**: ファイルベースの型安全なルーティング
- **React 19**: 最新のReactフレームワーク
- **Tailwind CSS v4 + shadcn/ui**: スタイリングとUIコンポーネント
- **TanStack Query**: サーバーステート管理
- **Hono RPC Client**: 型安全なバックエンド通信
- **JSZip**: ブラウザ上でのZIPファイル解析

詳細は[アーキテクチャ概要](../docs/architecture/overview.md)を参照してください。

## 🏗️ アーキテクチャ（2025-11-04リファクタリング済み）

管理画面は以下の原則に従ってリファクタリングされています：

- **Single Responsibility Principle**: 各ファイルが単一の責任を持つ
- **ファイルサイズ制限**: 最大331行（主要コンポーネントは100-200行以内）
- **DRY原則**: 重複コードを完全に排除
- **完全な型安全性**: `any`や`as`を使用しない

詳細は[実装パターン集](../docs/guides/implementation-patterns.md)を参照してください。

## 📚 ドキュメント

詳細な情報は以下のドキュメントを参照してください：

- **[認証システム](../docs/api/authentication.md)** - Discord Webhook + JWT認証
- **[APIエンドポイント](../docs/api/endpoints.md)** - 管理画面API
- **[実装パターン集](../docs/guides/implementation-patterns.md)** - ZIP一括アップロード、画像管理など
- **[テスト哲学](../docs/testing/philosophy.md)** - テストの原則と実装方法

## 🌐 デプロイ

### 手動デプロイ

```bash
# Wranglerにログイン（初回のみ）
bunx wrangler login

# production環境にデプロイ
bun run deploy
```

### 自動デプロイ（GitHub Actions）

`main`ブランチへのプッシュ時、`admin/`ディレクトリに変更があると自動的にデプロイされます。

**必要な設定**:
- GitHubリポジトリのSecretsに`CLOUDFLARE_API_TOKEN`と`CLOUDFLARE_ACCOUNT_ID`を設定

詳細は[デプロイメントガイド](../docs/guides/deployment.md)を参照してください。

### 本番環境

本番環境: `admin.policy-detective.starry-night.dev`

デプロイは以下の設定で実行されます:
- **Workers名**: `policy-detective-admin`
- **カスタムドメイン**: `admin.policy-detective.starry-night.dev`
- **環境変数**: `ENVIRONMENT=production`
