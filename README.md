# 政策探偵（Policy Detective）

カードゲーム「政策探偵」のオンライン版です。プレイヤーが「探偵」と「政治家」に分かれ、政治家役が決めたカードを探偵役が3回の質問で当てるゲームです。

## 🎮 ゲーム概要

- **プレイ人数**: 2人以上（政治家役1人 + 探偵役1〜3人）、またはAI対戦（1人プレイ）
- **AI対戦モード（実装済み）**:
  - 🤖 **探偵 vs AI政治家**: プレイヤーが探偵役、AIが政治家役
  - 🤖 **政治家 vs AI探偵**: プレイヤーが政治家役、AIが探偵役
  - Google Gemini 2.0 Flash APIを使用した高度なAI対戦
  - AIは質問への適切な回答、戦略的な質問生成、論理的な推理を実行
- **カードの仕様**:
  - カードプールには約40枚の政策カードが存在
  - 各ゲームでは部屋作成時にランダムに11枚を重複なしで選択
  - 選択されたカードはDBに保存され、そのゲームで使用される
  - AI対戦時も正解カードはランダム選択（AIバイアスを排除）
- **ゲームの流れ**:
  1. **役職選択**: トップページで「ゲームを始める」をクリックし、表示名と役職を選択
     - **政治家役**: 部屋を作成（オプションでパスワード保護 / AI対戦モード切替）
     - **探偵役**: ランダムマッチング / パスワード入力 / AI対戦モード切替
  2. **マッチング**: 政治家は探偵の参加を待つ。探偵が一人以上参加したら、政治家がマッチング終了ボタンを押して次へ（AI対戦時は自動スキップ）
  3. **カード選択**: 政治家役がカードを1枚選ぶ（AI政治家の場合は自動ランダム選択）
  4. **質問タイム**: 探偵役が3回の質問を通じて、選ばれたカードを推理する（AI探偵の場合は自動質問生成）
  5. **推理**: 探偵役は選ばれたカードを当てる（3回質問しなくても推理可能、AI探偵の場合は自動推理）
  6. **結果**: 正解すれば探偵役の勝ち、不正解なら政治家役の勝ち
- **回答形式**: 「はい」「多分そう」「多分違う」「いいえ」の4段階

## 🚀 技術スタック

- **フロントエンド（一般ユーザー用）**
  - ⚡ [TanStack Start](https://tanstack.com/router) - 型安全なルーティング
  - ⚛️ React 19
  - 🎨 Tailwind CSS v4 + [shadcn/ui](https://ui.shadcn.com/)
  - 📦 [TanStack Query](https://tanstack.com/query) - データフェッチング
  - 🔌 WebSocket（実装済み） - リアルタイム通信

- **管理画面（admin/）**
  - ⚡ [TanStack Start](https://tanstack.com/router) - フロントエンドと同じスタック
  - ⚛️ React 19
  - 🎨 Tailwind CSS v4 + [shadcn/ui](https://ui.shadcn.com/)
  - 🔐 Discord Webhook認証（実装済み）
  - カード情報管理（追加、編集、削除）
  - 統計情報の表示
  - アクセスログの確認

- **バックエンド**
  - 🔥 [Hono](https://hono.dev/) - 軽量で高速なWebフレームワーク
  - ☁️ Cloudflare Workers - エッジコンピューティング
  - 🗄️ [Cloudflare D1](https://developers.cloudflare.com/d1/) - SQLiteベースのサーバーレスDB
  - 🔄 [Drizzle ORM](https://orm.drizzle.team/) - TypeScript型安全なORM
  - 🔗 [Hono RPC](https://hono.dev/docs/guides/rpc) - 型安全なAPI通信
  - 🔌 Durable Objects（実装済み） - WebSocket通信
  - 🤖 Google Gemini 2.0 Flash API（実装済み） - AI対戦機能
  - 🎯 [Vercel AI SDK](https://sdk.vercel.ai/) - 構造化出力によるAI応答生成

- **画像ホスティング（images/）**（2025-11-04リファクタリング済み）
  - 🔥 [Hono](https://hono.dev/) - 軽量なAPIサーバー
  - 📦 Cloudflare R2 - オブジェクトストレージ（カード画像保存）
  - ☁️ Cloudflare Workers - エッジコンピューティング
  - 🖼️ 画像アップロード（5MB制限、PNG/JPG/WEBP/GIF対応）
  - 🔐 ユニークなファイルキー生成（nanoid使用）
  - 🏗️ backendと同じfactory構造（1ファイル1エンドポイント、完全な型安全性）

- **開発環境**
  - 🐰 [Bun](https://bun.com) - 高速なJavaScriptランタイム
  - 📦 Bunワークスペースによるモノレポ管理
  - 🔧 TypeScript - 完全な型サポート
  - 🎯 Biome - 高速なフォーマッター/リンター
  - 🚀 GitHub Actions - CI/CD
  - ✅ [Vitest](https://vitest.dev/) - 高速なユニットテストフレームワーク
  - 🧪 [@cloudflare/vitest-pool-workers](https://developers.cloudflare.com/workers/testing/vitest-integration/) - Cloudflare Workers用テスト環境
  - 🎭 [@testing-library/react](https://testing-library.com/react) - Reactコンポーネントテスト

## 📋 前提条件

- [Bun](https://bun.sh) がインストールされていること

## 🛠️ セットアップ

### 1. 依存関係をインストール

```bash
bun install
```

### 2. D1データベースの初期化（初回のみ）

```bash
cd backend
bunx wrangler d1 create policy-detective-db
# 出力された設定をwrangler.jsoncに追加（既に設定済み）

# マイグレーションを適用
bun run db:migrate:local  # ローカル環境
bun run db:migrate:prod   # 本番環境
```

### 3. R2バケットの作成（初回のみ、画像アップロード機能を使う場合）

```bash
# 画像保存用のR2バケットを作成
bunx wrangler r2 bucket create policy-detective-card-images
# バケット名は images/wrangler.jsonc で設定済み
```

### 4. Discord Webhook URLとJWT Secretの設定（管理画面を使う場合）

```bash
# backend/.dev.vars ファイルを作成して以下の環境変数を設定
# DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN
# JWT_SECRET=your-secure-random-string-here

# 本番環境では以下のコマンドでシークレットとして設定
cd backend
bunx wrangler secret put DISCORD_WEBHOOK_URL
bunx wrangler secret put JWT_SECRET
```

Discord Webhook URLの取得方法:
1. Discordサーバーの設定 → 連携サービス → ウェブフック
2. 「新しいウェブフック」をクリック
3. ウェブフックURLをコピー

JWT_SECRETの生成方法:
```bash
# ランダムな文字列を生成（例）
openssl rand -base64 32
```

### 5. Gemini API Keyの設定（AI対戦機能を使う場合）

AI対戦機能を使用する場合、Google Gemini APIキーが必要です。

```bash
# backend/.dev.vars ファイルに以下の環境変数を追加
# GEMINI_API_KEY=your-gemini-api-key-here

# 本番環境では以下のコマンドでシークレットとして設定
cd backend
bunx wrangler secret put GEMINI_API_KEY
```

Gemini API Keyの取得方法:
1. [Google AI Studio](https://aistudio.google.com/apikey) にアクセス
2. 「Create API Key」をクリック
3. APIキーをコピー
4. `backend/.dev.vars`に追加

### 6. 環境変数の設定

管理画面を使用する場合、APIキーの設定が必要です。

```bash
# バックエンドの環境変数設定
cd backend
cp .env.example .env
# .env ファイルを開き、ADMIN_API_KEYに安全なランダム文字列を設定

# 管理画面の環境変数設定
cd ../admin
cp .env.example .env
# .env ファイルを開き、バックエンドと同じAPIキーを設定
```

### 7. 開発サーバーを起動

```bash
bun run dev
```

これにより以下が起動します：
- フロントエンド: http://localhost:3000
- バックエンド: http://localhost:8787
- 管理画面: http://localhost:3001
- 画像サーバー: http://localhost:3002

## 📁 プロジェクト構造

```
.
├── frontend/               # 一般ユーザー用フロントエンド
│   ├── src/
│   │   ├── components/     # Reactコンポーネント
│   │   ├── routes/         # TanStack Routerのルート
│   │   ├── hooks/          # カスタムフック
│   │   ├── lib/           # ユーティリティ関数
│   │   └── styles.css     # グローバルスタイル
│   └── package.json
│
├── admin/                 # 管理画面
│   ├── src/
│   │   ├── components/     # Reactコンポーネント
│   │   ├── routes/         # TanStack Routerのルート
│   │   └── lib/           # ユーティリティ関数
│   └── package.json
│
├── backend/               # バックエンドAPI
│   ├── src/
│   │   ├── index.ts       # Honoアプリケーションのエントリー
│   │   ├── routes/        # エンドポイント別のハンドラー
│   │   │   ├── general.ts # 汎用API（health, root）
│   │   │   ├── cards.ts   # カード関連API
│   │   │   ├── rooms.ts   # ルーム関連API
│   │   │   ├── games.ts   # ゲーム関連API
│   │   │   └── admin.ts   # 管理画面用API（統計、ログ、カード管理）
│   │   ├── middleware/    # ミドルウェア
│   │   │   └── adminAuth.ts # 管理者API認証
│   │   └── db/
│   │       └── schema.ts  # Drizzleスキーマ定義
│   ├── drizzle/           # マイグレーションファイル
│   ├── drizzle.config.ts  # Drizzle設定
│   ├── wrangler.jsonc     # Cloudflare Workers設定
│   ├── .env.example       # 環境変数サンプル
│   └── package.json
│
├── images/                # 画像ホスティングサーバー（2025-11-04リファクタリング済み）
│   ├── src/
│   │   ├── index.ts       # Honoアプリケーションのエントリー
│   │   ├── lib/           # 共通ライブラリ（factory、types）
│   │   ├── routes/        # エンドポイント別のハンドラー（get-root、upload、get-image）
│   │   └── schemas/       # Zodバリデーションスキーマ
│   ├── wrangler.jsonc     # Cloudflare Workers設定
│   └── package.json
│
├── docs/                  # ドキュメント
│   └── 要件.md            # プロジェクト要件定義
│
├── package.json           # ルートpackage.json
├── biome.json             # Biome設定
├── tsconfig.json          # TypeScript設定
└── CLAUDE.md              # AIアシスタント向けガイド
```

## 🗄️ データベーススキーマ

Drizzle ORMとCloudflare D1を使用してデータを管理します。

### テーブル一覧

- **cards**: 政策カード情報（タイトル、説明、画像キー、有効/無効）
  - `imageKey`: R2のファイルキー（例: `cards/abc123.jpg`）
  - `imageUrl`: 非推奨、移行期間中のみ保持
- **rooms**: ゲームルーム（公開/非公開、パスワード、ホストプレイヤーID、部屋状態、AI対戦フラグ）
  - `hostPlayerId`: 部屋作成者（政治家または探偵）のユーザーID
  - `password`: 8桁英数字の自動生成パスワード（パスワード保護時のみ）
  - `isPublic`: 公開フラグ（パスワード保護時はfalse）
  - `isAiGame`: AI対戦フラグ（AI対戦時はtrue）
  - `status`: 部屋の状態（matching, card_selecting, playing, finished）
- **roomCards**: 部屋カード中間テーブル（各部屋で使用する11枚のカードを管理）
- **games**: ゲーム記録（選択カード、勝敗、質問履歴）
- **questions**: 質問・回答履歴（質問内容、回答、質問者）
- **playerSessions**: プレイヤーセッション（接続状態、役割、ホストフラグ）
  - `isHost`: ホスト（部屋作成者）フラグ
- **adminLogs**: 管理画面アクセスログ
- **authCodes**: 管理画面認証コード（Discord Webhook経由、8桁英数字、15分有効期限）

詳細は`backend/src/db/schema.ts`を参照してください。

### マイグレーション

```bash
cd backend

# スキーマ変更後、マイグレーションを生成
bun run db:generate

# ローカル環境に適用
bun run db:migrate:local

# 本番環境に適用
bun run db:migrate:prod

# Drizzle Studioでデータベースを確認
bun run db:studio
```

## 🔗 Hono RPCで型安全なAPI通信

Hono RPCを使用すると、バックエンドのAPIをフロントエンドから型安全に呼び出すことができます。

### 現在のAPIエンドポイント

**汎用**
- `GET /` - APIバージョン情報
- `GET /health` - ヘルスチェック

**カード**
- `GET /cards` - カード一覧取得

**ルーム**
- `GET /rooms` - マッチング中のルーム一覧取得
- `POST /rooms` - ルーム作成
  - リクエストボディ: `{ hostPlayerId, displayName, withPassword?, maxPlayers? }`
  - 政治家として自動的にセッションを作成
  - `withPassword: true` の場合、8桁英数字のパスワードを自動生成
  - レスポンス: `{ id, name, password?, ... }`
- `POST /rooms/random-match` - ランダムマッチング（探偵用）
  - リクエストボディ: `{ displayName, userId }`
  - 人数が少ないmatching状態の部屋に自動参加
  - 部屋がない場合は404を返す（フロントエンドで待機画面に遷移）
- `POST /rooms/join-by-password` - パスワードで部屋に参加（探偵用）
  - リクエストボディ: `{ displayName, password }`
  - パスワードが一致する部屋に参加
  - パスワードが正しくない場合は404を返す
- `GET /rooms/:id` - ルーム詳細取得
- `POST /rooms/:id/start-game` - マッチング終了（カード選択段階に移行）
- `DELETE /rooms/:id` - ルーム削除

**WebSocket**
- `GET /ws/:roomId` - ゲームルームのWebSocket接続（Durable Objects）
- `GET /ws/matchmaking/queue` - マッチング待機用WebSocket接続（MatchmakingQueue Durable Object）

**ゲーム**
- `GET /games` - ゲーム一覧取得
- `POST /games` - ゲーム作成
- `GET /games/:id` - ゲーム詳細取得
- `PUT /games/:id` - ゲーム更新（結果記録）
- `GET /games/:id/questions` - ゲームの質問・回答一覧取得

**管理画面**
- `POST /admin/auth/request-code` - 認証コード要求（Discord Webhookへ送信、8桁英数字、15分有効）
- `POST /admin/auth/verify-code` - 認証コード検証（成功時にJWTトークンを返す）
- `POST /admin/auth/verify-token` - JWTトークン検証
**管理画面（認証必須）**

すべての管理画面APIは`X-Admin-API-Key`ヘッダーによる認証が必要です。

- `GET /admin/stats` - 統計情報取得
- `GET /admin/logs` - 管理ログ一覧取得
- `POST /admin/logs` - 管理ログ記録
- `GET /admin/games` - ゲーム一覧取得
- `GET /admin/games/:id` - ゲーム詳細取得
- `POST /admin/cards` - カード作成
- `PUT /admin/cards/:id` - カード更新
- `DELETE /admin/cards/:id` - カード削除

**画像サーバー** (http://localhost:3002)
- `POST /upload` - 画像アップロード（R2にファイルキーを返す）
  - Content-Type: multipart/form-data
  - フィールド名: `file`
  - 最大サイズ: 5MB
  - 対応形式: PNG, JPG, WEBP, GIF
- `GET /:key` - 画像取得（R2からファイルを返す）
  - 例: `GET /cards/abc123.jpg`

詳細は`backend/README.md`を参照してください。

## ✅ テスト

このプロジェクトでは、**Vitest v3.0.5**を使用した包括的なテストを実装しています。Vitestは、Viteネイティブで高速な実行、Jest互換のAPI、TypeScript/ESM対応など、モダンな機能を提供します。

### テストの概要

#### バックエンド（Cloudflare Workers環境）
- **テストツール**: Vitest + @cloudflare/vitest-pool-workers
- **対象**: API エンドポイント、データベース操作
- **特徴**: Cloudflare Workers環境を完全にエミュレート
- **テストファイル**:
  - `backend/src/routes/cards.test.ts` - カードAPI（CRUD操作、8テスト）
  - `backend/src/routes/rooms.test.ts` - ルームAPI（作成、参加、カード割り当て）
- **カバレッジ**: 8/8 (100%)

#### フロントエンド
- **テストツール**: Vitest + @testing-library/react + jsdom
- **対象**: Reactコンポーネント、ユーティリティ関数
- **特徴**: React 19対応、型安全なテスト
- **テストファイル**:
  - `frontend/src/components/game/QuestionDialog.test.tsx` - 質問ダイアログコンポーネント
  - `frontend/src/lib/utils.test.ts` - ユーティリティ関数
- **カバレッジ**: 15/15 (100%)

#### 管理画面
- **テストツール**: Vitest + @testing-library/react + jsdom
- **対象**: 管理画面コンポーネント
- **セットアップ**: フロントエンドと同様の構成
- **注**: 現在、テストファイルなし（今後追加予定）

#### 画像サービス（Cloudflare Workers + R2）
- **テストツール**: Vitest + @cloudflare/vitest-pool-workers
- **対象**: 画像アップロード、取得、バリデーション
- **注**: R2ストレージの分離が困難なため、複雑なテストは削除済み

### テストの実行

```bash
# 全サービスのテストを実行
bun run test

# 特定のサービスのみテスト
bun run test:backend    # バックエンドのみ
bun run test:frontend   # フロントエンドのみ
bun run test:admin      # 管理画面のみ
bun run test:images     # 画像サービスのみ

# watchモードで実行（ファイル変更時に自動再実行）
bun run test:watch

# カバレッジ付きで実行（フロントエンド/管理画面のみ）
cd frontend && bun run test:coverage
cd admin && bun run test:coverage
```

### テストの特徴

- **型安全性**: すべてのテストでTypeScriptの型チェックが有効
- **高速実行**: Vitestの並列実行により、数秒でテスト完了
- **モックなし**: Cloudflare Workers環境を完全にエミュレートし、実際のD1/R2を使用
- **カバレッジ**: v8カバレッジプロバイダーで詳細な測定が可能
- **副作用の少ないテスト**: 開発環境に影響を与えない設計
  - 開発用DBのリセットや削除を行わない
  - 開発用ストレージの削除を行わない
  - テスト実行前後でのデータクリーンアップを各テスト内で完結
  - テストごとに`beforeEach`でデータを削除し、独立した環境を確保

### 認証テストの実装パターン

管理者APIなど、JWT認証が必要なエンドポイントのテストには、以下のヘルパー関数を使用します：

```typescript
// backend/src/test-helpers.ts
export async function getValidTestToken(): Promise<string> {
  // 認証コードをリクエスト
  const requestResponse = await testClient.auth["request-code"].$post()

  // DBから認証コードを取得
  const db = drizzle(env.policy_detective_db, { schema })
  const authCodes = await db.select().from(schema.authCodes)
  const code = authCodes[0].code

  // 認証コードを検証してトークンを取得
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

詳細は各サービスの`vitest.config.ts`を参照してください。

## 📝 利用可能なスクリプト

### ルートディレクトリ

- `bun run dev` - フロントエンドとバックエンドを同時起動
- `bun run test` - 全サービスのテストを実行
- `bun run test:watch` - 全サービスのテストをwatchモードで実行
- `bun run test:backend` - バックエンドのテストのみ実行
- `bun run test:frontend` - フロントエンドのテストのみ実行
- `bun run test:admin` - 管理画面のテストのみ実行
- `bun run test:images` - 画像サービスのテストのみ実行
- `bun run check` - 全ワークスペースの型チェック（`tsc --noEmit`）
- `bun run check:root` - ルートディレクトリのみ型チェック
- `bun run check:frontend` - フロントエンドのみ型チェック
- `bun run check:backend` - バックエンドのみ型チェック
- `bun run check:admin` - 管理画面のみ型チェック
- `bun run check:images` - 画像サービスのみ型チェック
- `bun run format` - コードフォーマット（Biome）

### フロントエンド（`frontend/`）

- `bun run dev` - 開発サーバー起動（ポート3000）
- `bun run build` - プロダクションビルド
- `bun run serve` - ビルドしたアプリのプレビュー
- `bun run check` - 型チェック（`tsc --noEmit`）
- `bun run test` - テスト実行
- `bun run test:watch` - テストをwatchモードで実行
- `bun run test:coverage` - カバレッジ付きでテスト実行

### 管理画面（`admin/`）

- `bun run dev` - 開発サーバー起動（ポート3001）
- `bun run build` - プロダクションビルド
- `bun run check` - 型チェック（`tsc --noEmit`）
- `bun run test` - テスト実行
- `bun run test:watch` - テストをwatchモードで実行
- `bun run test:coverage` - カバレッジ付きでテスト実行

### バックエンド（`backend/`）

- `bun run dev` - Wrangler開発サーバー起動
- `bun run deploy` - Cloudflare Workersへデプロイ
- `bun run check` - 型チェック（`tsc --noEmit`）
- `bun run test` - テスト実行（Cloudflare Workers環境）
- `bun run test:watch` - テストをwatchモードで実行
- `bun run cf-typegen` - Cloudflareバインディングの型生成
- `bun run db:generate` - マイグレーション生成
- `bun run db:migrate:local` - ローカルDBにマイグレーション適用
- `bun run db:migrate:prod` - 本番DBにマイグレーション適用
- `bun run db:studio` - Drizzle Studioでデータベースを確認

### 画像サーバー（`images/`）

- `bun run dev` - Wrangler開発サーバー起動（ポート3002）
- `bun run deploy` - Cloudflare Workersへデプロイ
- `bun run check` - 型チェック（`tsc --noEmit`）
- `bun run test` - テスト実行（Cloudflare Workers環境）
- `bun run test:watch` - テストをwatchモードで実行

## 🚀 デプロイ

### バックエンド（Cloudflare Workers）

1. `wrangler`にログイン

```bash
cd backend
bunx wrangler login
```

2. 環境変数（Secrets）を設定

```bash
# 管理者APIキーを設定
bunx wrangler secret put ADMIN_API_KEY
# プロンプトで安全なランダム文字列を入力
```

3. D1データベースのマイグレーションを本番環境に適用

```bash
bun run db:migrate:prod
```

4. デプロイ実行

```bash
bun run deploy
```

本番環境: `api.policy-detective.starry-night.dev`

### 管理画面

管理画面のデプロイ時は、環境変数`VITE_ADMIN_API_KEY`にバックエンドと同じAPIキーを設定してください。

### フロントエンド

Cloudflare Pages等の静的サイトホスティングサービスにデプロイします。

```bash
cd frontend
bun run build
# distディレクトリをホスティングサービスにアップロード
```

## 🎯 今後の実装予定

- [x] ルーム作成・参加機能（API実装済み）
- [x] ゲームロジックの基礎実装（API実装済み）
- [x] 管理画面の基盤（ワークスペース作成済み）
- [x] 統計情報の表示（API実装済み）
- [x] 画像ホスティングサーバーの実装（Cloudflare R2実装済み）
- [x] 管理画面の画像アップロード機能（ドラッグ&ドロップ対応）
- [x] Discord Webhook認証（実装済み）
- [x] WebSocket通信（Cloudflare Durable Objects実装済み）
- [x] リアルタイム質問・回答機能（実装済み）
- [x] マッチング→カード選択→ゲームプレイの段階的フロー（実装済み）
- [x] フロントエンドのマッチング画面実装（実装済み）
- [x] フロントエンドのカード選択画面実装（実装済み）
- [x] 完全なゲームフロー（ルーム作成→マッチング→カード選択→質問・回答→推理→結果表示）
- [x] AI対戦機能（Gemini 2.0 Flash API、実装済み）
  - [x] 探偵プレイヤー vs AI政治家
  - [x] 政治家プレイヤー vs AI探偵
  - [x] 構造化出力による型安全なAI応答
- [ ] モバイル対応の改善
- [ ] ゲームリプレイ機能

## 📚 参考リソース

- [要件定義](./docs/要件.md)
- [バックエンドREADME](./backend/README.md)
- [AIアシスタント向けガイド](./CLAUDE.md)

## 📄 ライセンス

MIT
