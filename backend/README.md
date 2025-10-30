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
- `PUT /cards/:id` - カード更新
  ```json
  {
    "title": "更新後タイトル",
    "description": "更新後の説明",
    "imageUrl": "https://example.com/image.png",
    "isActive": true
  }
  ```
- `DELETE /cards/:id` - カード削除

### ルーム管理

- `GET /rooms` - ルーム一覧取得
- `GET /rooms/:id` - ルーム詳細取得
- `POST /rooms` - ルーム作成
  ```json
  {
    "name": "ルーム名",
    "isPublic": true,
    "password": "pass123", // 非公開の場合
    "maxPlayers": 3
  }
  ```
- `POST /rooms/:id/join` - ルームに参加
  ```json
  {
    "displayName": "プレイヤー名",
    "password": "pass123" // 非公開ルームの場合
  }
  ```
- `DELETE /rooms/:id` - ルーム削除

### ゲーム管理

- `GET /games` - ゲーム一覧取得
- `GET /games/:id` - ゲーム詳細取得
- `POST /games` - ゲーム作成
  ```json
  {
    "roomId": "room-uuid",
    "selectedCardId": 1,
    "politicianPlayerId": "player-uuid",
    "detectivePlayerIds": ["player1-uuid", "player2-uuid"]
  }
  ```
- `PUT /games/:id` - ゲーム更新（結果記録）
  ```json
  {
    "questionsCount": 3,
    "result": "detective_win",
    "guessedCardId": 1,
    "finishedAt": "2024-01-01T00:00:00Z"
  }
  ```
- `GET /games/:id/questions` - ゲームの質問・回答一覧取得

### 管理画面

- `GET /admin/stats` - 統計情報取得
  ```json
  {
    "cards": { "total": 50, "active": 45 },
    "games": { "total": 100, "detectiveWins": 60, "politicianWins": 40, "avgQuestions": 2.5 },
    "rooms": { "total": 30, "active": 5 }
  }
  ```
- `GET /admin/logs?limit=100` - 管理ログ一覧取得
- `POST /admin/logs` - 管理ログ記録
  ```json
  {
    "action": "create_card",
    "details": { "cardId": 1, "title": "新しいカード" }
  }
  ```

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
