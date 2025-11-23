# プロジェクトガイド

このドキュメントは、AIアシスタントがこのプロジェクトを理解し、効果的に作業するためのガイドです。

## 📌 プロジェクト概要

このプロジェクトは、カードゲーム「政策探偵」のオンライン版です。TanStack Start、Hono、Cloudflare D1、Drizzle ORMを使用したフルスタックWebアプリケーションです。プレイヤーが「探偵」と「政治家」に分かれ、政治家役が決めたカードを探偵役が3回の質問で当てるゲームをオンラインで実現します。

### 主な機能
- ✅ 完全なゲームフロー（役職選択 → マッチング → ゲームプレイ → 結果表示）
- ✅ WebSocketによるリアルタイム通信（Cloudflare Durable Objects）
- ✅ マルチプレイヤー対応（政治家1人、探偵1人以上）
- ✅ AI対戦機能（Google Gemini 2.0 Flash API）
- ✅ 管理画面（Discord Webhook + JWT認証）

**詳細**: [README.md](./README.md) を参照してください。

---

## 📚 ドキュメント索引

### アーキテクチャ
- [アーキテクチャ概要](./docs/architecture/overview.md) - モノレポ構成、技術スタック
- [各サービスの詳細](./docs/architecture/services.md) - frontend、backend、admin、images

### 開発ガイド
- [開発ワークフロー](./docs/guides/workflow.md) - 新機能追加の手順
- [実装パターン集](./docs/guides/implementation-patterns.md) - 推奨される実装パターン
- [コーディング規約](./docs/guides/coding-conventions.md) - 命名規則、フォーマット
- [トラブルシューティング](./docs/guides/troubleshooting.md) - よくある問題と解決方法

### API仕様
- [APIエンドポイント](./docs/api/endpoints.md) - 全エンドポイントのリファレンス
- [WebSocketプロトコル](./docs/api/websocket-protocol.md) - WebSocket通信の詳細
- [認証](./docs/api/authentication.md) - Discord Webhook + JWT認証

### データベース
- [スキーマ詳細](./docs/database/schema.md) - 全テーブルの詳細説明
- [マイグレーション](./docs/database/migrations.md) - マイグレーション手順

### テスト
- [テスト哲学とパターン](./docs/testing/philosophy.md) - テストの原則と実装パターン

---

## ⚠️ 重要な開発上の注意事項

### 1. Hono RPC とcreateFactoryパターン（必須）

**バックエンドの実装原則**:
- **1ファイル1エンドポイント原則**に従う（平均30行、最大113行）
- **`createFactory`を使用**して完全な型推論を実現
- **共通ライブラリ**（`backend/src/lib/`）に共通ロジックを集約

**実装例**:
```typescript
// backend/src/lib/factory.ts
import { createFactory } from "hono/factory"
import type { Bindings } from "./types"

export const factory = createFactory<{ Bindings: Bindings }>()
```

```typescript
// backend/src/routes/cards/get-cards.ts
import { factory } from "../../lib/factory"
import { createDb } from "../../lib/database"

export const getCards = factory.createHandlers(async (c) => {
  const db = createDb(c.env.policy_detective_db)
  const cards = await db.select().from(schema.cards)
  return c.json(cards)
})
```

**重要**:
- `createHandlers`は配列を返すため、スプレッド演算子（`...`）でルートに登録: `app.get("/cards", ...getCards)`
- `as`や`any`を一切使用せず、完全な型推論を実現
- `AppType`をエクスポートしてフロントエンド側の型安全性を確保

**詳細**: [実装パターン集](./docs/guides/implementation-patterns.md#2-apiエンドポイントの実装createfactoryパターン)

---

### 2. WebSocket実装の注意点（最重要）

**useEffectの依存配列問題**:

コールバック関数（`onOpen`、`onClose`、`onError`）を依存配列に含めると、**無限ループが発生します**。

**解決策**: `useRef`でコールバック関数を保存し、依存配列から除外します。

```typescript
// frontend/src/hooks/useGameWebSocket.ts
export function useGameWebSocket(options: UseGameWebSocketOptions) {
  const { roomId, displayName, onOpen, onClose, onError } = options

  // useRefでコールバック関数を保存
  const onOpenRef = useRef(onOpen)
  const onCloseRef = useRef(onClose)
  const onErrorRef = useRef(onError)

  // コールバック関数を最新の状態に保つ
  useEffect(() => {
    onOpenRef.current = onOpen
    onCloseRef.current = onClose
    onErrorRef.current = onError
  }, [onOpen, onClose, onError])

  useEffect(() => {
    const ws = new WebSocket(`ws://localhost:8787/ws/${roomId}`)

    ws.onopen = () => {
      setIsConnected(true)
      ws.send(JSON.stringify({ type: 'join', displayName }))
      onOpenRef.current?.()  // Refから呼び出す
    }

    // ... 他のイベントハンドラー

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close()
      }
    }
  }, [roomId, displayName])  // コールバック関数を依存配列から除外
}
```

**実装ファイル**: `frontend/src/hooks/useGameWebSocket.ts:15-35`

**詳細**: [WebSocketプロトコル](./docs/api/websocket-protocol.md#websocket接続の注意点)

---

### 3. テスト哲学（副作用の禁止）

**基本原則**: このプロジェクトでは、**副作用の少ないテストのみを作成する**という原則を採用しています。

**禁止されている操作**:
- ❌ 開発用DBの完全リセットや削除
- ❌ 開発用ストレージ（R2バケットなど）の削除
- ❌ 開発環境に永続的な影響を与える操作
- ❌ 外部サービス（Discord Webhookなど）への実際のリクエスト

**推奨されるテストパターン**:
```typescript
// ✅ 良い例: 各テストでデータをクリーンアップ
beforeEach(async () => {
  const db = drizzle(env.policy_detective_db, { schema })
  await db.delete(schema.cards) // テーブルのデータのみ削除
})
```

**詳細**: [テスト哲学とパターン](./docs/testing/philosophy.md)

---

### 4. AI対戦機能の統合方法

AI対戦機能は、Google Gemini 2.0 Flash APIを使用して実装されています。AIプレイヤーは既存のWebSocketシステムに統合され、通常のプレイヤーと同じように振る舞います。

**重要なポイント**:
- AIプレイヤーは通常のプレイヤーと同じように`playerSessions`テーブルに登録
- 既存のゲームフローを最大限再利用
- **カード選択はランダム**（AIバイアスを排除）
- Vercel AI SDKの`generateObject`を使用してZodスキーマによる構造化出力を実現
- **AI対戦モードでは、マッチング画面をスキップして自動的にゲーム開始**
  - AIプレイヤー追加時に自動的にマッチング終了とカード選択フェーズに移行
  - ユーザー体験がよりスムーズに

**実装ファイル**:
- `backend/src/lib/gemini.ts` - Gemini AI機能
- `backend/src/lib/game-room/ai-players/` - AIプレイヤー関連

**詳細**: [実装パターン集](./docs/guides/implementation-patterns.md#8-ai対戦機能の実装)

---

### 5. 定数管理

**基本原則**:
- すべてのURL定数は各サービスの`config/constants.ts`に集約
- **フロントエンド/管理画面**: `import.meta.env.MODE`で環境分岐（Viteの機能）
- **バックエンド**: `env.ENVIRONMENT`で環境分岐（関数として実装）

**定数ファイル**:
- `frontend/src/config/constants.ts` - フロントエンド用定数（API、画像、WebSocket URL）
- `admin/src/config/constants.ts` - 管理画面用定数（API、画像URL、認証トークンキー）
- `backend/src/config/constants.ts` - バックエンド用定数（関数形式、画像URL）

**バックエンドの実装例**:
```typescript
// backend/src/config/constants.ts
export function getImagesBaseUrl(env: Bindings): string {
  return env.ENVIRONMENT === "development"
    ? "http://localhost:18787"
    : "https://images.policy-detective.starry-night.dev"
}

// 使用側: backend/src/routes/cards/get-cards.ts
const baseUrl = getImagesBaseUrl(c.env)
```

**詳細**: [実装パターン集](./docs/guides/implementation-patterns.md#9-定数管理)

---

### 6. 画像管理（imageKey vs imageUrl）

**新方式**（推奨）:
- DBには`imageKey`のみを保存（R2のファイルパス、例: `cards/abc123.jpg`）
- APIレスポンス時に`imageUrl`を動的生成（`{IMAGES_BASE_URL}/{imageKey}`）
- `IMAGES_BASE_URL`は定数ファイルから取得

**旧方式**（非推奨）:
- DBに完全な`imageUrl`を保存
- 移行期間中のみ保持

**認証の注意**:
- 画像アップロード（`POST /upload`）は**JWT認証が必須**
- 画像取得（`GET /:key`）は認証不要（公開アクセス）
- 管理画面では`uploadImage()`ヘルパー関数が自動的にJWTトークンを付与

**実装ファイル**:
- `backend/src/lib/images.ts` - 画像URL生成
- `backend/src/config/constants.ts` - 定数
- `images/src/middleware/jwtAuth.ts` - JWT認証
- `admin/src/lib/client.ts` - 認証付きアップロード

**詳細**: [実装パターン集](./docs/guides/implementation-patterns.md#5-画像アップロード実装)

---

### 7. エラーロギング（重要）

**Discord通知機能**:
- すべてのエラーは`logError(env, context, error)`関数でロギング
- コンソールへの出力 + Discord Webhookで管理者に自動通知
- Discord送信は非同期（`void`）で実行し、エラー処理を遅延させない

**実装例**:
```typescript
import { logError } from "../../lib/logger"

try {
  // 何らかの処理
} catch (error) {
  logError(c.env, "POST /auth/request-code", error)
  throw new HTTPException(500, { message: "エラーメッセージ" })
}
```

**実装ファイル**:
- `backend/src/lib/logger.ts` - バックエンド用ロガー
- `images/src/lib/logger.ts` - 画像サービス用ロガー

**詳細**: [実装パターン集](./docs/guides/implementation-patterns.md#12-エラーロギングdiscord通知)

---

### 8. バリデーション（Zod）

**すべての外部入力を検証**:
- リクエストボディ、パラメータ、クエリ文字列を型安全にバリデーション
- `@hono/zod-validator`を使用
- スキーマファイル: `backend/src/schemas/*.ts`

**実装例**:
```typescript
// backend/src/schemas/cards.ts
export const createCardSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(1000),
  imageKey: z.string().nullable().optional(),
})

// backend/src/routes/cards/create-card.ts
export const createCard = factory.createHandlers(
  zValidator("json", createCardSchema),
  async (c) => {
    const body = c.req.valid("json") // 型安全な検証済みデータ
    // ...
  },
)
```

**詳細**: [実装パターン集](./docs/guides/implementation-patterns.md#3-バリデーション実装zod)

---

### 9. ゲーム状態フロー（重要）

```
matching
  ↓ (政治家がカード選択)
card_selecting
  ↓ (カード選択完了)
questioning  ← ここが重要！（"playing"ではない）
  ↓ (探偵が推理実行)
finished
```

**重要**: カード選択後の状態は`"questioning"`であり、`"playing"`ではありません（`backend/src/durable-objects/GameRoom.ts:405`）。

---

### 10. 環境変数

**開発環境**: `backend/.dev.vars`、`images/.dev.vars`

**必須のシークレット**:
```bash
# backend/.dev.vars
JWT_SECRET=your_jwt_secret_key_at_least_64_characters_long
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/your_webhook_url
GEMINI_API_KEY=your_gemini_api_key_here  # AI対戦機能用
```

**本番環境**: `wrangler secret put`でシークレットを設定

**詳細**: [認証](./docs/api/authentication.md)

---

### 11. FOREIGN KEY制約の扱い（カード削除）

**重要**: カード削除時に`roomCards`テーブルがカードを参照しているため、FOREIGN KEY制約エラーが発生します。

**実装パターン**:
```typescript
// backend/src/routes/cards/delete-card.ts:30-31
// 1. 関連するroomCardsを先に削除
await db.delete(schema.roomCards).where(eq(schema.roomCards.cardId, id))

// 2. カードを削除
await db.delete(schema.cards).where(eq(schema.cards.id, id))
```

**参考**: 複数カード削除も同様のパターン（`backend/src/routes/cards/bulk-delete-cards.ts`）

**詳細**: [トラブルシューティング](./docs/guides/troubleshooting.md#5-カード削除時のforeign-key制約エラー)

---

### 12. コーディング規約（簡潔版）

- **命名規則**: PascalCase（コンポーネント）、camelCase（関数・変数）、UPPER_SNAKE_CASE（定数）
- **ファイルサイズ**: 200行以下を目標
- **TypeScript**: `any`や`as`を避ける、`strict: true`を維持
- **DRY原則**: 重複コードを排除

**詳細**: [コーディング規約](./docs/guides/coding-conventions.md)

---

## 🛠️ クイックスタート

### 開発環境のセットアップ

```bash
# 依存関係のインストール
bun install

# 全サービスを同時起動
bun run dev

# 全サービスの型チェック
bun run check
```

### よく使うコマンド

```bash
# データベースマイグレーション
cd backend
bun run db:generate      # マイグレーション生成
bun run db:migrate:local # ローカルに適用
bun run db:studio        # Drizzle Studio起動

# テスト実行
cd backend && bun run test
cd frontend && bun run test

# デプロイ
cd backend && bun run deploy
cd images && bun run deploy
```

**詳細**: [開発ワークフロー](./docs/guides/workflow.md)

---

## 🔗 各サービスのREADME

詳細なセットアップとデプロイ方法は、各サービスのREADME.mdを参照してください。

- [フロントエンド](./frontend/README.md)
- [バックエンド](./backend/README.md)
- [管理画面](./admin/README.md)
- [画像サービス](./images/README.md)

---

## 📖 参考リソース

### 公式ドキュメント
- [Hono](https://hono.dev/) - Webフレームワーク
- [Hono RPC ガイド](https://hono.dev/docs/guides/rpc) - RPC通信
- [TanStack Router](https://tanstack.com/router) - ルーティング
- [TanStack Query](https://tanstack.com/query) - サーバーステート管理
- [Drizzle ORM](https://orm.drizzle.team/) - ORM
- [Cloudflare Workers](https://developers.cloudflare.com/workers/) - エッジコンピューティング
- [Cloudflare D1](https://developers.cloudflare.com/d1/) - データベース
- [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/) - WebSocket
- [Cloudflare R2](https://developers.cloudflare.com/r2/) - オブジェクトストレージ
- [Vercel AI SDK](https://sdk.vercel.ai/) - AI統合
- [Google AI Studio](https://aistudio.google.com/) - Gemini APIキー取得

### プロジェクト内ドキュメント
- [プロジェクトREADME](./README.md) - プロジェクト概要
- [ドキュメント索引](./docs/README.md) - すべてのドキュメントへのリンク

---

このガイドを参照しながら開発を進めてください。より詳細な情報が必要な場合は、上記のリンクから関連ドキュメントにアクセスしてください。
