# Policy Detective - Backend

政策探偵ゲームのバックエンドAPI（Hono + Cloudflare D1 + Drizzle ORM）

## 技術スタック

- **Hono**: 軽量・高速なWebフレームワーク
  - `createFactory`を使用した完全な型安全性
  - RPC形式のクライアントで型推論が可能
- **Cloudflare D1**: SQLiteベースのサーバーレスデータベース
- **Cloudflare Durable Objects**: WebSocketによるリアルタイム通信
- **Drizzle ORM**: TypeScript型安全なORM
- **Zod + @hono/zod-validator**: 入力値バリデーション
  - すべての外部入力を型安全に検証
  - リクエストボディ、パラメータ、クエリ文字列をバリデーション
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
  - レスポンスには部屋情報に加えて、その部屋で使用される11枚のカード情報（`cards`フィールド）が含まれる
- `POST /rooms` - ルーム作成
  ```json
  {
    "name": "ルーム名",
    "isPublic": true,
    "password": "pass123", // 非公開の場合
    "maxPlayers": 3
  }
  ```
  - 部屋作成時に、アクティブなカードから自動的に11枚をランダムに選択（Fisher-Yatesシャッフル）
  - 選択されたカードは`room_cards`テーブルに保存され、そのゲームで使用される
  - アクティブなカードが11枚未満の場合はエラーを返す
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

### WebSocket通信（Durable Objects）

リアルタイムゲーム進行のためのWebSocket接続を提供します。

#### 接続エンドポイント

- `GET /ws/:roomId` - ルーム別のWebSocket接続

#### WebSocketメッセージプロトコル

**クライアント → サーバー:**

```typescript
// プレイヤー参加
{
  "type": "join",
  "displayName": "プレイヤー1"
}

// カード選択（政治家のみ）
{
  "type": "card_selected",
  "cardId": 1
}

// 質問送信（探偵のみ）
{
  "type": "question",
  "questionText": "これは環境政策ですか？"
}

// 回答送信（政治家のみ）
{
  "type": "answer",
  "questionId": "question-uuid",
  "answer": "yes" | "probably_yes" | "probably_no" | "no"
}

// 推理実行（探偵のみ）
{
  "type": "guess",
  "cardId": 1
}
```

**サーバー → クライアント:**

```typescript
// 役割割り当て通知
{
  "type": "role_assigned",
  "role": "politician" | "detective" | "spectator"
}

// プレイヤー参加通知
{
  "type": "player_joined",
  "player": {
    "id": "player-uuid",
    "displayName": "プレイヤー1",
    "role": "detective",
    "isConnected": true
  }
}

// プレイヤー退出通知
{
  "type": "player_left",
  "playerId": "player-uuid"
}

// プレイヤーリスト更新
{
  "type": "players_update",
  "players": [...],
  "gameState": {...}
}

// ゲーム開始通知
{
  "type": "game_started",
  "gameState": {...}
}

// 質問通知
{
  "type": "question",
  "question": {
    "id": "question-uuid",
    "questionNumber": 1,
    "questionText": "これは環境政策ですか？",
    "askerPlayerId": "player-uuid",
    "askerDisplayName": "プレイヤー1"
  }
}

// 回答通知
{
  "type": "answer",
  "questionId": "question-uuid",
  "answer": "yes"
}

// ゲーム終了通知
{
  "type": "game_finished",
  "result": "detective_win" | "politician_win",
  "selectedCardId": 1,
  "guessedCardId": 1
}

// エラー通知
{
  "type": "error",
  "message": "エラーメッセージ"
}
```

#### テスト方法

開発サーバーを起動後、テストページにアクセス：

```
http://localhost:8787/test-websocket.html
```

複数のブラウザタブで開いて、マルチプレイヤー機能をテストできます。

#### 実装の詳細

- **ルームの分離**: 各ルームIDごとに独立したDurable Objectインスタンスを使用
- **役割管理**: 政治家1人、探偵最大3人、観戦者無制限を自動割り当て
- **状態管理**: Durable Object内でゲーム状態を保持し、接続中のすべてのプレイヤーにブロードキャスト
- **型安全性**: `src/types/websocket.ts`でメッセージ型を定義し、フロント・バック間で型を共有

実装ファイル（2025-11-04リファクタリング済み）:
- **Durable Objects本体**:
  - `src/durable-objects/GameRoom.ts` (306行) - メインのDurable Objectクラス
- **共通ライブラリ** (`src/lib/game-room/`):
  - `types.ts` (25行) - 共通型定義（PlayerSession, DisconnectTimerInfo, GameRoomContext）
  - `message-sender.ts` (137行) - WebSocket通信（broadcast, sendToPlayer, broadcastPlayersUpdate）
  - `disconnect-timer-manager.ts` (93行) - 切断タイマー管理（Durable Objects Alarms使用）
  - `role-manager.ts` (48行) - 役割割り当てロジック
  - `session-db.ts` (63行) - セッションDB操作
  - `player-manager.ts` (91行) - プレイヤー管理（参加・切断処理）
  - `game-flow-manager.ts` (253行) - ゲームフロー管理
  - `ai-player-manager.ts` (23行) - AIプレイヤー管理の統合エクスポート
- **参加処理** (`src/lib/game-room/join-handlers/`):
  - `helpers.ts` (152行) - 参加処理ヘルパー関数
  - `reconnection.ts` (74行) - 再接続処理
  - `new-join.ts` (111行) - 新規参加処理
- **AIプレイヤー** (`src/lib/game-room/ai-players/`):
  - `setup.ts` (85行) - AIプレイヤーセットアップ
  - `politician-actions.ts` (153行) - AI政治家のアクション
  - `detective-actions.ts` (182行) - AI探偵のアクション
  - `room-db.ts` (27行) - ルームDB操作
- **WebSocketエンドポイント**:
  - `src/routes/websocket/game-room.ts` - GameRoom WebSocket接続
  - `src/routes/websocket/matchmaking-queue.ts` - MatchmakingQueue WebSocket接続
- **メッセージ型定義**:
  - `src/types/websocket.ts` - フロント・バック間で共有される型
- **統合**:
  - `src/index.ts` - ルート統合とエクスポート

## データベーススキーマ

### cards（カード情報）
- ゲームで使用する政策カードを管理
- 管理画面から追加・編集・削除可能

### rooms（ゲームルーム）
- プレイヤーが集まるゲームルーム
- 公開/パスワード保護の設定

### roomCards（部屋カード中間テーブル）
- 各部屋で使用する11枚のカードを管理
- 部屋作成時にアクティブなカードから自動的にランダム選択（Fisher-Yatesシャッフル）
- カードプールには約40枚存在し、1プレイでは11枚を使用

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

## 型安全性とバリデーション

### リファクタリング済みアーキテクチャ（2025-11-02更新）

バックエンドは以下の原則に従って完全にリファクタリングされました：

- **1ファイル1関数**: 各エンドポイントが独立したファイルに（平均30行、最大113行）
- **共通ライブラリ**: `lib/`ディレクトリに共通ロジックを集約（Single Source of Truth）
- **完全な型安全性**: `as`や`any`を一切使用せず、完全な型推論を実現
- **DRY原則**: 重複コードを完全に排除

### HonoのcreateFactoryパターン

すべてのルートハンドラーは共通の`factory`を使用して定義されており、完全な型推論が可能です：

```typescript
// backend/src/lib/factory.ts
import { createFactory } from "hono/factory"
import type { Bindings } from "./types"

export const factory = createFactory<{ Bindings: Bindings }>()
```

```typescript
// backend/src/routes/cards/create-card.ts
import { zValidator } from "@hono/zod-validator"
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"
import { createCardSchema } from "../../schemas/cards"

// バリデーター付きハンドラー
export const createCard = factory.createHandlers(
  zValidator("json", createCardSchema),
  async (c) => {
    const db = createDb(c.env.policy_detective_db)
    const body = c.req.valid("json") // 型安全な検証済みデータ
    // ...
  },
)
```

### Zodバリデーション

すべての外部入力はZodスキーマで検証されます：

```typescript
// schemas/cards.ts
import { z } from "zod"

export const createCardSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(1000),
  imageKey: z.string().nullable().optional(),
})
```

バリデーションのベストプラクティス：
- `z.coerce.number()`でクエリパラメータを数値に変換
- `z.string().nullable().optional()`でオプショナルな文字列を表現
- エラーメッセージは日本語でユーザーフレンドリーに

### フロントエンドでの型推論

Hono RPCクライアントを使用することで、フロントエンドでも完全な型推論が可能：

```typescript
import { hc } from "hono/client"
import type { AppType } from "../../backend/src/index"

const client = hc<AppType>("http://localhost:8787")

// 型安全なAPI呼び出し
const response = await client.api.cards.$get()
const cards = await response.json() // 型が自動推論される
```

## テスト

### テストの実行

```bash
# テストを実行
bun run test

# watchモードで実行
bun run test:watch
```

### テスト哲学

このプロジェクトでは、**副作用の少ないテストのみを作成する**という原則を採用しています。

**テストで禁止されている操作**:
- ❌ 開発用DBの完全リセットや削除
- ❌ 開発用ストレージ（R2バケットなど）の削除
- ❌ 開発環境に永続的な影響を与える操作
- ❌ 外部サービス（Discord Webhookなど）への実際のリクエスト

**推奨されるテストパターン**:
```typescript
// ✅ 良い例: 各テストでデータをクリーンアップ
beforeEach(async () => {
  db = drizzle(env.policy_detective_db, { schema })
  await db.delete(schema.cards) // テーブルのデータのみ削除
})
```

### 認証テストの実装

JWT認証が必要なエンドポイントをテストする場合は、以下のヘルパー関数を使用します：

```typescript
// src/test-helpers.ts
export async function getValidTestToken(): Promise<string> {
  const requestResponse = await testClient.auth["request-code"].$post()
  const db = drizzle(env.policy_detective_db, { schema })
  const authCodes = await db.select().from(schema.authCodes)
  const code = authCodes[0].code
  const verifyResponse = await testClient.auth["verify-code"].$post({
    json: { code },
  })
  const data = await verifyResponse.json()
  return data.token
}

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

使用例：
```typescript
describe("Cards API", () => {
  let authClient: ReturnType<typeof hc<AppType>>

  beforeAll(async () => {
    await applyMigrations()
    const token = await getValidTestToken()
    authClient = createAuthClient(token)
  })

  it("should create a new card", async () => {
    const response = await authClient.admin.cards.$post({
      json: { title: "Test", description: "Test" },
    })
    expect(response.status).toBe(201)
  })
})
```

### マイグレーションの適用

テスト実行前にデータベースマイグレーションを適用する必要があります：

```typescript
// src/test-setup.ts
import { env } from "cloudflare:test"

export async function applyMigrations(db = env.policy_detective_db) {
  const statements = [
    // 全マイグレーションSQL文（単一行で記述）
  ]
  for (const statement of statements) {
    await db.exec(statement)
  }
}
```

テストで使用：
```typescript
beforeAll(async () => {
  await applyMigrations()
})
```

## スクリプト

| コマンド                   | 説明                               |
| -------------------------- | ---------------------------------- |
| `bun run dev`              | 開発サーバー起動                   |
| `bun run deploy`           | 本番環境にデプロイ                 |
| `bun run check`            | TypeScript型チェック               |
| `bun run test`             | テスト実行                         |
| `bun run test:watch`       | テスト（watchモード）              |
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

### WebSocket接続エラー

```bash
# 開発サーバーが正常に起動しているか確認
bun run dev

# ブラウザの開発者ツールでWebSocketの接続状態を確認
# - Network タブ → WS フィルター
# - Console タブでエラーメッセージを確認
```

### Durable Objectが認識されない

```bash
# wrangler.jsonc の設定を確認
# - durable_objects.bindings が正しく設定されているか
# - migrations が正しく設定されているか

# 型定義を再生成
bun run cf-typegen

# 開発サーバーを再起動
bun run dev
```
