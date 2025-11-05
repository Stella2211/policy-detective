# ドキュメント

このディレクトリには、プロジェクトの詳細なドキュメントが含まれています。

## ドキュメント一覧

### 📐 アーキテクチャ
- [アーキテクチャ概要](./architecture/overview.md) - モノレポ構成、技術スタック
- [各サービスの詳細](./architecture/services.md) - frontend、backend、admin、imagesの詳細

### 📝 開発ガイド
- [開発ワークフロー](./guides/workflow.md) - 新機能追加の手順
- [実装パターン集](./guides/implementation-patterns.md) - 推奨される実装パターン
- [コーディング規約](./guides/coding-conventions.md) - 命名規則、フォーマット、TypeScript規約
- [デプロイメント](./guides/deployment.md) - デプロイ手順、GitHub Actions、Cloudflare設定
- [トラブルシューティング](./guides/troubleshooting.md) - よくある問題と解決方法

### 🔌 API仕様
- [APIエンドポイント](./api/endpoints.md) - 全エンドポイントのリファレンス
- [WebSocketプロトコル](./api/websocket-protocol.md) - WebSocket通信の詳細
- [認証](./api/authentication.md) - JWT、Discord Webhook認証

### 🗄️ データベース
- [スキーマ詳細](./database/schema.md) - 全テーブルの詳細説明
- [マイグレーション](./database/migrations.md) - マイグレーション手順

### 🧪 テスト
- [テスト哲学とパターン](./testing/philosophy.md) - テストの原則と実装パターン

## クイックリンク

### プロジェクト全体
- [プロジェクトREADME](../README.md) - プロジェクト概要とクイックスタート
- [CLAUDE.md](../CLAUDE.md) - AI開発アシスタント向けガイド

### 各サービス
- [フロントエンド](../frontend/README.md) - TanStack Start、React 19
- [バックエンド](../backend/README.md) - Hono、Cloudflare Workers、D1
- [管理画面](../admin/README.md) - カード管理、統計、ログ
- [画像サービス](../images/README.md) - R2ストレージ、画像ホスティング

## ドキュメント配置ルール

新しいドキュメントを追加する際は、以下のルールに従ってください：

- **architecture/** - システムアーキテクチャ、技術スタック、設計判断
- **guides/** - 開発手順、実装パターン、ベストプラクティス
- **api/** - APIリファレンス、通信プロトコル
- **database/** - データベーススキーマ、マイグレーション
- **testing/** - テスト戦略、パターン、ツール

詳細は[`.claude/commands/update-docs.md`](../.claude/commands/update-docs.md)を参照してください。
