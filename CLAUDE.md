# プロジェクトガイド

このドキュメントは、AIアシスタントがこのプロジェクトを理解し、効果的に作業するためのガイドです。

## 📌 プロジェクト概要

このプロジェクトは、カードゲーム「政策探偵」のオンライン版です。TanStack Start、Hono、Cloudflare D1、Drizzle ORMを使用したフルスタックWebアプリケーションです。プレイヤーが「探偵」と「政治家」に分かれ、政治家役が決めたカードを探偵役が3回の質問で当てるゲームをオンラインで実現します。

**実装状況**:
- ✅ **完全なゲームフロー実装済み** - 役職選択 → ルーム作成/参加 → マッチング → カード選択 → 質問・回答 → 推理 → 結果表示
- ✅ **WebSocketによるリアルタイム通信** - Cloudflare Durable Objectsを使用（GameRoom + MatchmakingQueue）
- ✅ **マルチプレイヤー対応** - 政治家1人、探偵最大3人
- ✅ **AI対戦機能（実装済み）** - Google Gemini 2.0 Flash APIを使用
  - 探偵プレイヤー vs AI政治家：AIが質問に適切に回答
  - 政治家プレイヤー vs AI探偵：AIが戦略的に質問し、論理的に推理
  - Vercel AI SDKによる構造化出力で型安全なAI応答
  - 既存のWebSocketシステムと統合、最小限の変更で実装
- ✅ **役職選択とマッチングシステム** - トップページからの直感的なゲーム開始フロー
  - 政治家：部屋作成（パスワード保護 / AI対戦モード切替）
  - 探偵：ランダムマッチング / パスワード入力 / AI対戦モード切替
  - 待機画面：マッチング可能な部屋がない場合、WebSocketで通知を受け取る

**カードの仕様**:
- カードプールには約40枚の政策カードが存在
- 各ゲームでは部屋作成時にランダムに11枚を重複なしで選択
- 選択されたカードはDBに保存され、そのゲームで使用される

**パスワードの仕様**:
- 8桁英数字の自動生成（混同しやすい文字を除外: 0, O, 1, I, L）
- 政治家が部屋作成時に「パスワードで保護する」を選択可能
- パスワードは部屋作成後に政治家に表示され、コピー可能

## 🏗️ アーキテクチャ

### モノレポ構成
- **Bunワークスペース**を使用して4つのサービス（frontend、backend、admin、images）を管理
- ルートディレクトリから`bun run dev`で全サービスを同時起動可能
- ルートディレクトリから`bun run check`で全サービスの型チェックを一括実行可能
- 各サービスは独立したポートで実行（フロントエンド: 3000、バックエンド: 8787）

### フロントエンド（`/frontend`）（2025-11-04リファクタリング済み）
- **TanStack Start**: ファイルベースの型安全なルーティング
- **React 19**: 最新のReactフレームワーク
- **Tailwind CSS v4 + shadcn/ui**: スタイリングとUIコンポーネント
- **TanStack Query**: サーバーステート管理
- **Vite**: 開発サーバーとビルドツール
- **アーキテクチャ原則**:
  - Single Responsibility Principle: 各ファイルが単一の責任を持つ
  - ファイルサイズ制限: ほぼ全てのファイルが200行以下
  - DRY原則: 重複コードを排除
  - 完全な型安全性: `any`や`as`を使用しない

### バックエンド（`/backend`）
- **Hono**: 軽量・高速なWebフレームワーク
- **Cloudflare Workers**: エッジコンピューティング対応
- **Cloudflare D1**: SQLiteベースのサーバーレスデータベース
- **Drizzle ORM**: TypeScript型安全なORM
- **Wrangler**: Cloudflare CLIツール
- **Durable Objects**: WebSocket通信によるリアルタイムゲーム進行（実装済み）
- **Google Gemini 2.0 Flash API（実装済み）**: AI対戦機能
  - `generateAiPoliticianAnswer`: AI政治家の質問回答
  - `generateAiDetectiveQuestion`: AI探偵の質問生成
  - `generateAiDetectiveGuess`: AI探偵の推理実行
- **Vercel AI SDK（実装済み）**: 構造化出力によるAI応答生成
  - `@ai-sdk/google`: Gemini APIプロバイダー
  - `generateObject`: Zodスキーマによる型安全なAI応答
- **Zod + @hono/zod-validator**: 入力値バリデーション（実装済み）
  - 全エンドポイントで外部入力を検証
  - リクエストボディ、パラメータ、クエリ文字列の型安全なバリデーション
  - スキーマファイル: `backend/src/schemas/*.ts`

### 管理画面（`/admin`）（2025-11-04リファクタリング済み）
- **TanStack Start**: フロントエンドと同じスタック
- **React 19 + Tailwind CSS v4 + shadcn/ui**: UIコンポーネント
- **Discord Webhook + JWT認証（実装済み）**:
  - 簡易認証システム（8桁の英数字コード、15分有効期限）
  - Discord Webhookで認証コードを送信
  - JWT トークンによる認証状態管理（7日間有効）
  - AuthGateコンポーネント（`admin/src/components/AuthGate.tsx`）
  - 認証後のAPI呼び出しはJWTトークンをBearerトークンとして送信
- カード情報管理（追加、編集、削除）
- **画像アップロード機能（実装済み）**:
  - ドラッグ&ドロップ対応
  - プレビュー表示
  - ファイルサイズ・形式チェック（5MB、PNG/JPG/WEBP/GIF）
  - ImageUploadコンポーネント（`admin/src/components/ImageUpload.tsx`）
- **ZIP一括アップロード機能（実装済み）**:
  - ZIPファイルから複数のカードを一括追加
  - JSON/CSV形式のカードデータに対応
  - 画像の自動アップロード
  - 進捗表示とエラーハンドリング
  - BulkCardUploadコンポーネント（`admin/src/components/BulkCardUpload.tsx`）
  - JSZipによるブラウザ上でのZIP解析
- 統計情報の表示
- アクセスログの確認
- **アーキテクチャ原則**:
  - Single Responsibility Principle: 各ファイルが単一の責任を持つ
  - ファイルサイズ制限: 最大331行（主要コンポーネントは100-200行以内）
  - DRY原則: 重複コードを完全に排除
  - 完全な型安全性: `any`や`as`を使用しない

### 画像ホスティング（`/images`）（2025-11-04リファクタリング済み）
- **Cloudflare R2**: オブジェクトストレージ
- **Hono**: 軽量なAPIサーバー
- **nanoid**: ユニークなファイルキー生成
- **Zod + @hono/zod-validator**: ファイル形式・サイズバリデーション（実装済み）
- **アーキテクチャ原則**:
  - backendと同じfactory構造にリファクタリング済み
  - 1ファイル1エンドポイントの原則
  - lib/にfactory.tsとtypes.tsを配置
  - routes/に各エンドポイントを分離（get-root.ts、upload.ts、get-image.ts）
  - 完全な型安全性とDRY原則の遵守
- カード画像のホスティング
- **エンドポイント**:
  - `POST /upload`: 画像アップロード、ファイルキーを返す（5MB制限、JPEG/PNG/WEBP/GIF対応）
  - `GET /:key`: ファイルキーから画像を取得
- **ポート**: 3002（開発環境）

### テスト環境（すべてのサービス）
- **Vitest v3.0.5**: モダンで高速なテストフレームワーク
- **@cloudflare/vitest-pool-workers**: Cloudflare Workers環境でのテスト実行（backend/images）
- **@testing-library/react**: Reactコンポーネントのテスト（frontend/admin）
- **@testing-library/jest-dom**: DOMマッチャー（frontend/admin）
- **jsdom**: ブラウザ環境のエミュレート（frontend/admin）

#### テストファイルの配置
- テストファイルは実装ファイルと同じディレクトリに配置
- 命名規則: `*.test.ts` または `*.test.tsx`
- 例: `src/routes/cards.ts` → `src/routes/cards.test.ts`

#### 実装済みのテスト
**バックエンド**:
- `backend/src/routes/cards.test.ts` - カードAPI（CRUD、8テスト）
  - カバレッジ: 8/8 (100%)

**フロントエンド**:
- `frontend/src/components/game/QuestionDialog.test.tsx` - 質問ダイアログコンポーネント
- `frontend/src/lib/utils.test.ts` - ユーティリティ関数
  - カバレッジ: 15/15 (100%)

**画像サービス**:
- **注**: R2ストレージの分離が困難なため、複雑なテストは削除済み

#### テスト哲学（重要）

このプロジェクトでは、**副作用の少ないテストのみを作成する**という原則を採用しています。

**テストで禁止されている操作**:
- ❌ 開発用DBの完全リセットや削除
- ❌ 開発用ストレージ（R2バケットなど）の削除
- ❌ 開発環境に永続的な影響を与える操作
- ❌ 外部サービス（Discord Webhookなど）への実際のリクエスト

**推奨されるテストパターン**:
- ✅ 各テストの`beforeEach`でテーブルのデータを削除（`db.delete(schema.cards)`）
- ✅ テスト用の環境変数やモックで外部サービスをスキップ
- ✅ テスト実行後は自動的にクリーンアップ
- ✅ テストごとに独立した環境を確保

**具体例**:
```typescript
// ✅ 良い例: 各テストでデータをクリーンアップ
beforeEach(async () => {
  db = drizzle(env.policy_detective_db, { schema })
  await db.delete(schema.cards) // テーブルのデータのみ削除
})

// ❌ 悪い例: データベース全体をリセット
beforeAll(async () => {
  await resetDatabase() // 開発環境に影響を与える可能性
})
```

**認証テストの実装パターン**:
```typescript
// backend/src/test-helpers.ts
export async function getValidTestToken(): Promise<string> {
  // テスト用の認証コードを取得してトークンを生成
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

**テストの削除基準**:
以下のような特徴を持つテストは削除すべきです：
- 実装が過度に複雑で保守コストが高い
- 外部サービスへの依存が強い（Discord Webhook、R2など）
- テスト環境の分離が困難
- 開発環境に副作用を与えるリスクがある
- テストの価値が低い（ほぼ同じテストが他にある、など）

## 🔑 重要なファイルと役割

```
policy-detective/
├── frontend/                # フロントエンド（2025-11-04リファクタリング済み）
│   ├── src/
│   │   ├── routes/          # TanStack Routerのルート定義
│   │   │   ├── __root.tsx   # ルートレイアウト
│   │   │   ├── index.tsx    # ホームページ（ゲーム開始ボタン）
│   │   │   ├── waiting.tsx  # マッチング待機画面（WebSocket接続）
│   │   │   └── rooms.$id.tsx # ゲームルーム詳細・プレイ画面（244行）
│   │   │
│   │   ├── components/      # 再利用可能なコンポーネント
│   │   │   ├── ui/          # shadcn/uiコンポーネント
│   │   │   ├── RoleSelectionDialog.tsx  # 役職選択ダイアログ（154行）
│   │   │   │
│   │   │   ├── game/        # ゲームプレイ用コンポーネント
│   │   │   │   ├── GamePlay.tsx        # メインゲームプレイ（220行）
│   │   │   │   ├── GameHeader.tsx      # ゲームヘッダー（45行）
│   │   │   │   ├── CardGrid.tsx        # カード一覧表示（106行）
│   │   │   │   ├── CardSelectionDialog.tsx # カード選択確認（68行）
│   │   │   │   ├── GuessDialog.tsx     # 推理確認（74行）
│   │   │   │   ├── QuestionChat.tsx    # 質問・回答チャット（212行）
│   │   │   │   ├── QuestionDialog.tsx  # 質問ダイアログ（126行）
│   │   │   │   ├── PlayerList.tsx      # プレイヤーリスト（121行）
│   │   │   │   ├── MatchingScreen.tsx  # マッチング画面（148行）
│   │   │   │   ├── CardSelectionScreen.tsx # カード選択画面（144行）
│   │   │   │   ├── GameResult.tsx      # ゲーム結果表示（216行）
│   │   │   │   ├── ConnectionStatus.tsx # WebSocket接続状態（51行）
│   │   │   │   └── RoleBadge.tsx       # 役割バッジ（18行）
│   │   │   │
│   │   │   ├── role-selection/  # 役職選択関連コンポーネント
│   │   │   │   ├── PoliticianOptions.tsx  # 政治家オプション（64行）
│   │   │   │   └── DetectiveOptions.tsx   # 探偵オプション（93行）
│   │   │   │
│   │   │   └── room/            # ルーム関連コンポーネント
│   │   │       ├── PasswordDisplay.tsx    # パスワード表示（82行）
│   │   │       └── ConnectionScreen.tsx   # 接続中画面（36行）
│   │   │
│   │   ├── hooks/           # カスタムフック
│   │   │   ├── useGameWebSocket.ts     # WebSocket接続管理（217行）
│   │   │   ├── useGameDialogs.ts       # ダイアログ状態管理（99行）
│   │   │   ├── usePoliticianQuestion.ts # 政治家用質問表示（43行）
│   │   │   ├── useRoleSelection.ts     # 役職選択フォーム管理（118行）
│   │   │   └── use-mobile.ts           # モバイル判定（19行）
│   │   │
│   │   ├── lib/             # ユーティリティ関数
│   │   │   ├── client.ts    # API クライアント（Hono RPC、8行）
│   │   │   ├── utils.ts     # ユーティリティ関数（6行）
│   │   │   ├── userId.ts    # ユーザーID管理（localStorage、46行）
│   │   │   ├── game-status.ts # ゲームステータスユーティリティ（83行）
│   │   │   ├── room-actions.ts # 部屋作成・参加ロジック（145行）
│   │   │   └── websocket-message-handlers.ts # WebSocketメッセージハンドリング（229行）
│   │   │
│   │   ├── types/           # 型定義
│   │   │   └── websocket.ts # WebSocketメッセージ型（282行）
│   │   │
│   │   └── router.tsx       # ルーター設定
│   │
│   ├── README.md            # フロントエンドのドキュメント
│   └── package.json
│
├── admin/                   # 管理画面（2025-11-04リファクタリング済み）
│   ├── src/
│   │   ├── routes/          # TanStack Routerのルート定義
│   │   │   ├── __root.tsx   # ルートレイアウト
│   │   │   ├── index.tsx    # ダッシュボード（210行）
│   │   │   ├── cards.tsx    # カード管理（136行）
│   │   │   ├── games.tsx    # ゲーム一覧（124行）
│   │   │   ├── games.$id.tsx # ゲーム詳細（214行）
│   │   │   └── logs.tsx     # アクセスログ（135行）
│   │   │
│   │   ├── components/      # 再利用可能なコンポーネント
│   │   │   ├── ui/          # shadcn/uiコンポーネント
│   │   │   │
│   │   │   ├── cards/       # カード管理コンポーネント
│   │   │   │   ├── CardFormDialog.tsx    # フォームダイアログ（155行）
│   │   │   │   ├── CardGrid.tsx          # カード一覧（108行）
│   │   │   │   └── BulkUploadDialog.tsx  # 一括アップロード（60行）
│   │   │   │
│   │   │   ├── AuthGate.tsx         # 認証ゲート（260行）
│   │   │   ├── ImageUpload.tsx      # 画像アップロード（163行）
│   │   │   ├── BulkCardUpload.tsx   # ZIP一括アップロード（331行）
│   │   │   └── Header.tsx           # ヘッダー（105行）
│   │   │
│   │   ├── hooks/           # カスタムフック
│   │   │   ├── useCardMutations.ts  # カードCRUDミューテーション（83行）
│   │   │   └── use-mobile.ts        # モバイル判定（19行）
│   │   │
│   │   └── lib/             # ユーティリティ関数
│   │       ├── client.ts           # API クライアント（74行）
│   │       ├── images.ts           # 画像URL生成（16行）
│   │       ├── csv.ts              # CSV解析（46行）
│   │       ├── file-utils.ts       # ファイル操作（29行）
│   │       ├── type-guards.ts      # 型ガード（32行）
│   │       ├── validation.ts       # バリデーション（21行）
│   │       ├── badge-helpers.tsx   # バッジ生成（51行）
│   │       └── utils.ts            # ユーティリティ（6行）
│   │
│   ├── .env.example         # 環境変数のサンプル（現在は不要）
│   ├── README.md            # 管理画面のドキュメント
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── index.ts         # Honoアプリケーションのエントリー（ミドルウェア、ルート統合）
│   │   ├── lib/             # 共通ユーティリティ（リファクタリング済み）
│   │   │   ├── types.ts     # 共通型定義（Bindings）
│   │   │   ├── factory.ts   # Honoファクトリー設定
│   │   │   ├── database.ts  # データベース接続ヘルパー
│   │   │   ├── images.ts    # 画像URL関連ヘルパー
│   │   │   ├── auth-code.ts # 認証コード生成・送信
│   │   │   ├── gemini.ts    # Gemini AI機能（AI政治家の回答、AI探偵の質問・推理）
│   │   │   ├── request-helpers.ts # IPアドレス・User-Agent取得
│   │   │   └── game-room/   # GameRoom Durable Object共通ライブラリ（2025-11-04リファクタリング済み）
│   │   │       ├── types.ts              # 共通型定義（PlayerSession, DisconnectTimerInfo, GameRoomContext）
│   │   │       ├── message-sender.ts     # WebSocket通信（broadcast, sendToPlayer, broadcastPlayersUpdate）
│   │   │       ├── disconnect-timer-manager.ts # 切断タイマー管理（Durable Objects Alarms使用）
│   │   │       ├── role-manager.ts       # 役割割り当てロジック
│   │   │       ├── session-db.ts         # セッションDB操作
│   │   │       ├── player-manager.ts     # プレイヤー管理（参加・切断処理）
│   │   │       ├── game-flow-manager.ts  # ゲームフロー管理
│   │   │       ├── ai-player-manager.ts  # AIプレイヤー管理の統合エクスポート
│   │   │       ├── join-handlers/        # 参加処理関連
│   │   │       │   ├── helpers.ts        # 参加処理ヘルパー関数
│   │   │       │   ├── reconnection.ts   # 再接続処理
│   │   │       │   └── new-join.ts       # 新規参加処理
│   │   │       └── ai-players/           # AIプレイヤー関連
│   │   │           ├── setup.ts          # AIプレイヤーセットアップ
│   │   │           ├── politician-actions.ts # AI政治家のアクション
│   │   │           ├── detective-actions.ts  # AI探偵のアクション
│   │   │           └── room-db.ts        # ルームDB操作
│   │   ├── routes/          # エンドポイント別のハンドラー（1ファイル1関数）
│   │   │   ├── general/     # 汎用API
│   │   │   │   ├── get-root.ts   # GET /
│   │   │   │   ├── get-health.ts # GET /health
│   │   │   │   └── index.ts      # エクスポート統合
│   │   │   ├── cards/       # カード関連API
│   │   │   │   ├── get-cards.ts    # GET /cards
│   │   │   │   ├── create-card.ts  # POST /admin/cards
│   │   │   │   ├── update-card.ts  # PUT /admin/cards/:id
│   │   │   │   ├── delete-card.ts  # DELETE /admin/cards/:id
│   │   │   │   └── index.ts        # エクスポート統合
│   │   │   ├── rooms/       # ルーム関連API
│   │   │   │   ├── get-rooms.ts         # GET /rooms
│   │   │   │   ├── get-room.ts          # GET /rooms/:id
│   │   │   │   ├── create-room.ts       # POST /rooms
│   │   │   │   ├── random-match.ts      # POST /rooms/random-match
│   │   │   │   ├── join-by-password.ts  # POST /rooms/join-by-password
│   │   │   │   ├── start-game.ts        # POST /rooms/:id/start-game
│   │   │   │   ├── delete-room.ts       # DELETE /rooms/:id
│   │   │   │   └── index.ts             # エクスポート統合
│   │   │   ├── games/       # ゲーム関連API
│   │   │   │   ├── get-games.ts           # GET /games
│   │   │   │   ├── get-game.ts            # GET /games/:id
│   │   │   │   ├── create-game.ts         # POST /games
│   │   │   │   ├── update-game.ts         # PUT /games/:id
│   │   │   │   ├── get-game-questions.ts  # GET /games/:id/questions
│   │   │   │   └── index.ts               # エクスポート統合
│   │   │   ├── auth/        # 認証関連API
│   │   │   │   ├── request-code.ts    # POST /auth/request-code
│   │   │   │   ├── verify-code.ts     # POST /auth/verify-code
│   │   │   │   ├── verify-token.ts    # POST /auth/verify-token
│   │   │   │   ├── cleanup-codes.ts   # POST /admin/auth/cleanup-codes
│   │   │   │   └── index.ts           # エクスポート統合
│   │   │   ├── admin/       # 管理画面用API
│   │   │   │   ├── stats/           # 統計情報
│   │   │   │   │   ├── get-stats.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── logs/            # ログ管理
│   │   │   │   │   ├── get-logs.ts
│   │   │   │   │   ├── create-log.ts
│   │   │   │   │   └── index.ts
│   │   │   │   ├── games/           # ゲーム管理
│   │   │   │   │   ├── get-games.ts
│   │   │   │   │   ├── get-game-detail.ts
│   │   │   │   │   └── index.ts
│   │   │   │   └── index.ts         # 管理ルートの統合エクスポート
│   │   │   └── websocket/   # WebSocket接続
│   │   │       ├── game-room.ts          # GET /ws/:roomId
│   │   │       ├── matchmaking-queue.ts  # GET /ws/matchmaking/queue
│   │   │       └── index.ts              # エクスポート統合
│   │   ├── middleware/      # ミドルウェア
│   │   │   └── jwtAuth.ts   # JWT認証ミドルウェア（/admin/*エンドポイントを保護）
│   │   ├── schemas/         # Zodバリデーションスキーマ
│   │   │   ├── cards.ts     # カード関連スキーマ
│   │   │   ├── rooms.ts     # ルーム関連スキーマ
│   │   │   ├── games.ts     # ゲーム関連スキーマ
│   │   │   ├── auth.ts      # 認証関連スキーマ
│   │   │   └── admin.ts     # 管理関連スキーマ
│   │   ├── durable-objects/ # Durable Objects実装
│   │   │   ├── GameRoom.ts  # ゲームルーム用WebSocket管理
│   │   │   └── MatchmakingQueue.ts  # マッチング待機管理（WebSocket通知）
│   │   ├── utils/
│   │   │   └── password.ts  # パスワード生成ユーティリティ（8桁英数字）
│   │   ├── types/
│   │   │   └── websocket.ts # WebSocketメッセージ型定義
│   │   └── db/
│   │       └── schema.ts    # Drizzleスキーマ定義
│   ├── drizzle/
│   │   └── migrations/      # マイグレーションファイル
│   ├── public/
│   │   └── test-websocket.html  # WebSocketテストページ
│   ├── drizzle.config.ts    # Drizzle設定
│   ├── wrangler.jsonc       # Cloudflare Workers設定（Durable Objects含む）
│   ├── worker-configuration.d.ts  # Cloudflareバインディング型定義
│   ├── .env.example         # 環境変数のサンプル（JWT_SECRET, DISCORD_WEBHOOK_URL）
│   ├── README.md            # バックエンドのドキュメント
│   └── package.json
│
├── images/                  # 画像ホスティングサーバー（2025-11-04リファクタリング済み）
│   ├── src/
│   │   ├── index.ts         # Honoアプリケーションのエントリー
│   │   ├── lib/             # 共通ライブラリ
│   │   │   ├── factory.ts   # Honoファクトリー設定
│   │   │   └── types.ts     # 共通型定義（Bindings）
│   │   ├── routes/          # エンドポイント別のハンドラー
│   │   │   ├── get-root.ts  # GET /
│   │   │   ├── upload.ts    # POST /upload
│   │   │   ├── get-image.ts # GET /:key
│   │   │   └── index.ts     # エクスポート統合
│   │   └── schemas/         # Zodバリデーションスキーマ
│   │       └── upload.ts    # アップロード関連スキーマ
│   ├── wrangler.jsonc       # Cloudflare Workers設定
│   └── package.json
│
├── docs/
│   └── 要件.md              # プロジェクト要件定義
│
├── package.json             # ルートパッケージ（ワークスペース定義）
├── biome.json              # コードフォーマット・リント設定
├── tsconfig.json           # TypeScript設定
├── README.md               # プロジェクトREADME
└── CLAUDE.md               # このファイル（AIアシスタント向けガイド）
```

## 🛠️ 開発ワークフロー

### 新機能追加時の手順

1. **データベーススキーマの定義**（必要に応じて）
   ```typescript
   // backend/src/db/schema.ts
   export const newTable = sqliteTable("new_table", {
     id: text("id").primaryKey(),
     name: text("name").notNull(),
     createdAt: integer("created_at", { mode: "timestamp" })
       .notNull()
       .default(sql`(unixepoch())`),
   })
   ```

   スキーマ変更後：
   ```bash
   cd backend
   bun run db:generate      # マイグレーション生成
   bun run db:migrate:local # ローカルに適用
   ```

2. **バックエンドAPIの実装**

   **リファクタリング済みの構造（2025-11-02更新）：**

   バックエンドは1ファイル1関数の原則に従い、完全にリファクタリングされました。

   **共通ライブラリの使用：**

   ```typescript
   // backend/src/routes/cards/get-cards.ts
   import { factory } from "../../lib/factory"          // 共通ファクトリー
   import { createDb } from "../../lib/database"        // DB接続ヘルパー
   import { addImageUrl, getImagesBaseUrl } from "../../lib/images"  // 画像URL
   import * as schema from "../../db/schema"

   /**
    * GET /cards - カード一覧を取得
    */
   export const getCards = factory.createHandlers(async (c) => {
     const db = createDb(c.env.policy_detective_db)
     const cards = await db.select().from(schema.cards)
     const baseUrl = getImagesBaseUrl(c.env)

     return c.json(cards.map((card) => addImageUrl(card, baseUrl)))
   })
   ```

   **バリデーション付きエンドポイント：**

   ```typescript
   // backend/src/routes/cards/create-card.ts
   import { zValidator } from "@hono/zod-validator"
   import { factory } from "../../lib/factory"
   import { createDb } from "../../lib/database"
   import { addImageUrl, getImagesBaseUrl } from "../../lib/images"
   import { createCardSchema } from "../../schemas/cards"
   import * as schema from "../../db/schema"

   /**
    * POST /admin/cards - 新しいカードを作成
    */
   export const createCard = factory.createHandlers(
     zValidator("json", createCardSchema),
     async (c) => {
       const db = createDb(c.env.policy_detective_db)
       const body = c.req.valid("json") // 型安全な検証済みデータ

       const result = await db
         .insert(schema.cards)
         .values({
           title: body.title,
           description: body.description,
           imageKey: body.imageKey ?? null,
         })
         .returning()

       const baseUrl = getImagesBaseUrl(c.env)
       return c.json(addImageUrl(result[0], baseUrl), 201)
     },
   )
   ```

   **index.tsでの統合：**

   ```typescript
   // backend/src/routes/cards/index.ts
   export { getCards } from "./get-cards"
   export { createCard } from "./create-card"
   export { updateCard } from "./update-card"
   export { deleteCard } from "./delete-card"
   ```

   ```typescript
   // backend/src/index.ts
   import { Hono } from "hono"
   import { getCards, createCard, updateCard, deleteCard } from "./routes/cards"

   const app = new Hono<{ Bindings: Bindings }>()

   const routes = app
     .get("/cards", ...getCards)
     .post("/admin/cards", ...createCard)
     .put("/admin/cards/:id", ...updateCard)
     .delete("/admin/cards/:id", ...deleteCard)
     // ... 他のエンドポイント

   export type AppType = typeof routes  // 型エクスポート
   ```

   **重要なポイント**:
   - **1ファイル1関数**: 各エンドポイントが独立したファイルに（平均30行、最大113行）
   - **共通ライブラリ**: `lib/`ディレクトリに共通ロジックを集約（Single Source of Truth）
   - **完全な型安全性**: `as`や`any`を一切使用せず、完全な型推論を実現
   - **DRY原則**: 重複コードを完全に排除
   - `createFactory`を使用することで完全な型推論が可能
   - `createHandlers`は配列を返すため、スプレッド演算子（`...`）でルートに登録
   - バリデーターとハンドラーを`createHandlers`に渡すことで型が自動推論される
   - `c.req.valid("json")`で型安全に検証済みデータにアクセス可能

3. **フロントエンドでの型安全な呼び出し**
   ```typescript
   // frontend/src/lib/api.ts
   import { hc } from 'hono/client'
   import type { AppType } from '../../backend/src/index'

   const client = hc<AppType>('http://localhost:8787')
   ```

4. **テストの作成**（推奨）

   実装と同時にテストを作成することを推奨します：

   ```typescript
   // backend/src/routes/cards.test.ts
   import { describe, it, expect, beforeEach } from "vitest"
   import { SELF } from "cloudflare:test"

   describe("Cards API", () => {
     beforeEach(async () => {
       // テスト前のセットアップ
     })

     it("should return all cards", async () => {
       const response = await SELF.fetch("http://localhost/cards")
       expect(response.status).toBe(200)
       // ... アサーション
     })
   })
   ```

   テスト実行：
   ```bash
   cd backend && bun run test        # 一度実行
   cd backend && bun run test:watch  # watchモード
   ```

5. **ルートの追加**（TanStack Router）
   - `frontend/src/routes/`に新しいファイルを作成
   - ファイル名がURLパスに対応（`about.tsx` → `/about`）
   - サーバが起動されている場合、自動的にテンプレートが生成されます

6. **UIコンポーネントの追加**
   - shadcn/uiのコンポーネントは`frontend/src/components/ui/`に配置済み
   - 必要に応じて追加
   - 今後の更新を容易にするため、`ui/`フォルダ内のコンポーネントは直接編集しないことを推奨

## 💡 開発のヒント

### 型安全性を保つ
- バックエンドの型定義（`AppType`）を必ずエクスポート
- フロントエンドでは`hono/client`の`hc`関数で型を適用
- TanStack Routerのファイルベースルーティングを活用
- Drizzle ORMでデータベース操作も型安全に

### データベース操作
- Drizzleインスタンスは各リクエストで作成する（軽量）
  ```typescript
  const db = drizzle(c.env.policy_detective_db, { schema })
  ```
- タイムスタンプは`integer`型 + `mode: "timestamp"`で管理
- `returning()`でINSERT/UPDATE後のデータを取得
- Drizzle Studioでローカルデータベースを確認可能

### パフォーマンス最適化
- TanStack Queryでサーバーステートをキャッシュ
- React.lazy()でコード分割
- Cloudflare WorkersでエッジにAPIをデプロイ
- D1はSQLiteベースで高速

### エラーハンドリング
- バックエンドで`HttpException`を使用してHTTPエラーコードを適切に返す
- フロントエンドではTanStack QueryのエラーハンドリングとRCCを活用
- zod でバリデーション（フロント・バック両方）

## 📦 依存関係の管理

### 新しいパッケージの追加
```bash
# フロントエンドに追加
cd frontend && bun add package-name

# バックエンドに追加
cd backend && bun add package-name

# ルートに追加（開発ツール等）
bun add -D package-name
```

### 更新
```bash
bun update  # すべての依存関係を更新
```

## 🔍 トラブルシューティング

### よくある問題と解決方法

1. **型エラーが発生する**
   - プロジェクトルートで`bun run check`を実行すると、全ワークスペース（frontend、backend、admin、images）の型チェックが実行されます
   - 個別のワークスペースのみチェックする場合:
     - `bun run check:frontend` - フロントエンドのみ
     - `bun run check:backend` - バックエンドのみ
     - `bun run check:admin` - 管理画面のみ
     - `bun run check:images` - 画像サービスのみ
     - `bun run check:root` - ルートディレクトリのみ
   - バックエンドの`AppType`が正しくエクスポートされているか確認
   - `tsconfig.json`のパス設定を確認
   - Cloudflareバインディング型定義を再生成: `cd backend && bun run cf-typegen`

2. **開発サーバーが起動しない**
   - ポート（フロントエンド: 3000、バックエンド: 8787）が使用中でないか確認
   - `node_modules`を削除して`bun install`を再実行
   - 各ワークスペースで個別に依存関係をインストール

3. **Cloudflare Workersへのデプロイエラー**
   - まず`bunx wrangler login`でログインする
   - `wrangler.jsonc`が正しく設定されているか確認
   - Cloudflareアカウントでの認証状態を確認

4. **データベース関連のエラー**
   - **ローカルDBが見つからない**: `bun run dev`を一度実行してデータベースを初期化
   - **マイグレーションエラー**: `drizzle/migrations/`のファイルを確認し、必要に応じて`bun run db:generate`で再生成
   - **スキーマ変更が反映されない**: マイグレーション生成後、`bun run db:migrate:local`を実行
   - **Drizzle Studioが起動しない**: 先に`bun run dev`でローカルDBを初期化する必要がある

5. **WebSocket / Durable Objects関連のエラー**
   - **WebSocket接続が失敗する**: 開発サーバーが正常に起動しているか確認（`bun run dev`）
   - **Durable Objectが認識されない**: `wrangler.jsonc`の設定を確認し、`bun run cf-typegen`で型定義を再生成
   - **マイグレーションエラー**: `wrangler.jsonc`の`migrations`セクションが正しく設定されているか確認
   - **メッセージが届かない**: ブラウザの開発者ツールでWebSocketの接続状態とメッセージを確認
   - **型エラーが出る**: `backend/src/types/websocket.ts`の型定義を確認し、クライアント・サーバー間で整合性を保つ

## 🚀 推奨される実装パターン

### データベーススキーマ定義
```typescript
// backend/src/db/schema.ts
import { sql } from "drizzle-orm"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"

export const cards = sqliteTable("cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
})
```

### API エンドポイントの実装（createFactoryパターン）

#### ルートハンドラーファイルの作成

`createFactory`を使用した型安全な実装：

```typescript
// backend/src/routes/cards.ts
import { createFactory } from "hono/factory"
import { zValidator } from "@hono/zod-validator"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import { createCardSchema } from "../schemas/cards"

type Bindings = Cloudflare.Env

const factory = createFactory<{ Bindings: Bindings }>()

/**
 * GET /cards - カード一覧を取得
 */
export const getCards = factory.createHandlers(async (c) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const cards = await db.select().from(schema.cards)
  return c.json(cards)
})

/**
 * POST /cards - 新しいカードを作成
 */
export const createCard = factory.createHandlers(
  zValidator("json", createCardSchema),
  async (c) => {
    const db = drizzle(c.env.policy_detective_db, { schema })
    const body = c.req.valid("json") // 型安全な検証済みデータ

    const result = await db
      .insert(schema.cards)
      .values({
        title: body.title,
        description: body.description,
        imageKey: body.imageKey ?? null,
      })
      .returning()

    return c.json(result[0], 201)
  },
)
```

#### メインファイルでの統合
```typescript
// backend/src/index.ts
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { createLog, getLogs, getStats } from "./routes/admin"
import { createCard, deleteCard, getCards, updateCard } from "./routes/cards"
import { createGame, getGame, getGameQuestions, getGames, updateGame } from "./routes/games"
import { getHealth, getRoot } from "./routes/general"
import { createRoom, deleteRoom, getRoom, getRooms, joinRoom } from "./routes/rooms"

type Bindings = Cloudflare.Env

const app = new Hono<{ Bindings: Bindings }>()

// ミドルウェア
app.use("*", logger())
app.use("*", cors())

// ルート定義（createHandlersの結果をスプレッド演算子で展開）
const routes = app
  .get("/", ...getRoot)
  .get("/health", ...getHealth)
  .get("/cards", ...getCards)
  .get("/rooms", ...getRooms)
  .post("/rooms", ...createRoom)
  .get("/rooms/:id", ...getRoom)
  .post("/rooms/:id/join", ...joinRoom)
  .delete("/rooms/:id", ...deleteRoom)
  .get("/games", ...getGames)
  .post("/games", ...createGame)
  .get("/games/:id", ...getGame)
  .put("/games/:id", ...updateGame)
  .get("/games/:id/questions", ...getGameQuestions)
  .get("/admin/stats", ...getStats)
  .get("/admin/logs", ...getLogs)
  .post("/admin/logs", ...createLog)
  .post("/admin/cards", ...createCard)
  .put("/admin/cards/:id", ...updateCard)
  .delete("/admin/cards/:id", ...deleteCard)

export default app
export type AppType = typeof routes  // フロントエンド用の型エクスポート
```

**設計原則**：
- `createFactory`を使用することで完全な型推論が可能
- `createHandlers`は配列を返すため、スプレッド演算子（`...`）でルートに登録
- バリデーターとハンドラーを`createHandlers`に渡すことで型が自動推論される
- 各ルートハンドラーは個別の関数としてエクスポート
- `AppType`をエクスポートしてフロントエンドでの型安全性を確保

### バリデーション実装パターン（Zod）

全エンドポイントで外部入力を検証するため、zodと@hono/zod-validatorを使用します。

#### バリデーションスキーマの作成

```typescript
// backend/src/schemas/cards.ts
import { z } from "zod"

/**
 * POST /admin/cards - カード作成のバリデーションスキーマ
 */
export const createCardSchema = z.object({
  title: z.string().min(1, "タイトルは必須です").max(200, "タイトルは200文字以内で入力してください"),
  description: z.string().min(1, "説明は必須です").max(1000, "説明は1000文字以内で入力してください"),
  imageKey: z.string().nullable().optional(),
})

/**
 * PUT /admin/cards/:id - カード更新のパラメータバリデーション
 */
export const cardIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "IDは数値である必要があります").transform(Number),
})
```

#### ルートハンドラーでの使用

```typescript
// backend/src/routes/cards.ts
import type { Context } from "hono"
import { zValidator } from "@hono/zod-validator"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import { createCardSchema, cardIdParamSchema } from "../schemas/cards"

type Bindings = CloudflareBindings

/**
 * POST /cards - 新しいカードを作成
 */
export const createCardValidator = zValidator("json", createCardSchema)
export const createCard = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const body = c.req.valid("json") // 型安全な検証済みデータへのアクセス

  const result = await db
    .insert(schema.cards)
    .values({
      title: body.title,
      description: body.description,
      imageKey: body.imageKey || null,
    })
    .returning()

  return c.json(result[0], 201)
}
```

#### index.tsでvalidatorを適用

```typescript
// backend/src/index.ts
import { createCard, createCardValidator } from "./routes/cards"

const routes = app
  .post("/admin/cards", createCardValidator, createCard)
  .put("/admin/cards/:id", updateCardParamValidator, updateCardBodyValidator, updateCard)
```

**重要なポイント**：
- バリデーションスキーマは`backend/src/schemas/`に分類して配置
- バリデーターとハンドラーは両方エクスポート
- `c.req.valid("json")`で型安全に検証済みデータにアクセス
- エラーメッセージは日本語でユーザーフレンドリーに
- パラメータとボディの両方をバリデーションする場合は複数のvalidatorを指定

### フロントエンドのデータフェッチング
```typescript
// TanStack Queryのカスタムフック
export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    async queryFn() {
      const res = await client.api.users.$get()
      if (!res.ok) throw new Error('Failed to fetch')
      return await res.json()
    }
  })
}
```

### フォーム処理
```tsx
// React Hook Form + Zodの使用
const schema = z.object({
  name: z.string().min(1),
  email: z.string().email()
})

function Form() {
  const form = useForm({
    resolver: zodResolver(schema)
  })
  // ...
}
```

### フロントエンドリファクタリングパターン（2025-11-04実装）

フロントエンドは**可読性と保守性**を重視したリファクタリングが完了しており、以下のパターンに従っています。

#### コンポーネント分割の原則

**Before (451行):**
```tsx
// GamePlay.tsx - 全ての機能が1ファイルに集約
export function GamePlay() {
  const [showCardSelectDialog, setShowCardSelectDialog] = useState(false)
  const [showGuessDialog, setShowGuessDialog] = useState(false)
  // ... 大量の状態管理とロジック

  // ステータスメッセージの取得
  const getStatusMessage = () => { /* 20行のロジック */ }

  // ステータスバッジの色を取得
  const getStatusBadgeColor = () => { /* 20行のロジック */ }

  return (
    <div>
      {/* 200行以上のJSX */}
    </div>
  )
}
```

**After (220行 + 7個のサポートファイル):**
```tsx
// GamePlay.tsx - コアロジックのみ
import { useGameDialogs } from "../../hooks/useGameDialogs"
import { GameHeader } from "./GameHeader"
import { getStatusMessage } from "../../lib/game-status"

export function GamePlay(props: GamePlayProps) {
  const { showCardSelectDialog, handleCardSelectOpen, ... } = useGameDialogs(gameState)

  return (
    <div>
      <GameHeader {...headerProps} />
      {/* 簡潔なJSX */}
    </div>
  )
}
```

**新規作成ファイル:**
- `hooks/useGameDialogs.ts` (99行) - ダイアログ状態管理
- `lib/game-status.ts` (83行) - ステータスユーティリティ
- `components/game/GameHeader.tsx` (45行) - ヘッダーコンポーネント
- `components/game/CardSelectionDialog.tsx` (68行) - カード選択ダイアログ
- `components/game/GuessDialog.tsx` (74行) - 推理ダイアログ
- `components/game/RoleBadge.tsx` (18行) - 役割バッジ

#### フック抽出パターン

**複雑な状態管理はカスタムフックに分離:**

```typescript
// hooks/useGameDialogs.ts
export function useGameDialogs(gameState: GameState | null) {
  const [showCardSelectDialog, setShowCardSelectDialog] = useState(false)
  const [selectedCardForAction, setSelectedCardForAction] = useState<number | null>(null)

  const handleCardSelectOpen = useCallback((cardId: number) => {
    setSelectedCardForAction(cardId)
    setShowCardSelectDialog(true)
  }, [])

  // ... 他のダイアログ管理ロジック

  return {
    showCardSelectDialog,
    selectedCardForAction,
    handleCardSelectOpen,
    // ... 他の状態とハンドラー
  }
}
```

#### ユーティリティ関数の分離

**Before:**
```tsx
// コンポーネント内で定義
const getStatusMessage = () => {
  if (!gameState) return "..."
  switch (gameState.status) {
    // 20行のロジック
  }
}
```

**After:**
```typescript
// lib/game-status.ts
export function getStatusMessage(
  gameState: GameState | null,
  myRole: PlayerRole | null,
): string {
  if (!gameState) return "ゲームを待っています..."

  switch (gameState.status) {
    case "matching": return "プレイヤーを待っています..."
    case "card_selecting":
      return myRole === "politician"
        ? "カードを選択してください"
        : "政治家がカードを選択中..."
    // ... 他のケース
  }
}
```

#### WebSocketメッセージハンドリングの分離

**Before (337行):**
```typescript
// useGameWebSocket.ts
ws.onmessage = (event: MessageEvent) => {
  const message = JSON.parse(event.data)
  switch (message.type) {
    case "role_assigned":
      // 処理ロジック
    case "players_update":
      // 処理ロジック
    // ... 10個以上のケース
  }
}
```

**After (217行 + 229行):**
```typescript
// useGameWebSocket.ts
ws.onmessage = (event: MessageEvent) => {
  const message = JSON.parse(event.data)
  handleWebSocketMessage(message, context)
}

// lib/websocket-message-handlers.ts
export function handleWebSocketMessage(
  message: ServerMessage,
  context: MessageHandlerContext,
): void {
  switch (message.type) {
    case "role_assigned":
      handleRoleAssigned(message, context)
      break
    case "players_update":
      handlePlayersUpdate(message, context)
      break
    // ... 各ケースを個別の関数に
  }
}

function handleRoleAssigned(message: RoleAssignedMessage, context: MessageHandlerContext) {
  context.setMyRole(message.role)
}

function handlePlayersUpdate(message: PlayersUpdateMessage, context: MessageHandlerContext) {
  context.setPlayers(message.players)
  context.setGameState(message.gameState)
  // ... 処理ロジック
}
```

#### リファクタリングの成果

| 指標 | Before | After | 改善 |
|------|--------|-------|------|
| 最大ファイルサイズ | 451行 | 244行 | 46%削減 |
| 200行超のファイル数 | 4個 | 1個 | 75%削減 |
| コンポーネントの再利用性 | 低 | 高 | ○ |
| テスタビリティ | 低 | 高 | ○ |
| 型安全性 | 部分的 | 完全 | ○ |

### 画像アップロード実装パターン

管理画面のカード管理機能では、R2を使用した画像アップロード機能を実装しています。

#### imagesサービス（R2連携）

```typescript
// images/src/index.ts
import { Hono } from "hono"
import { cors } from "hono/cors"
import { nanoid } from "nanoid"

type Bindings = {
  CARD_IMAGES: R2Bucket
}

const app = new Hono<{ Bindings: Bindings }>()
app.use("*", cors())

const routes = app
  .post("/upload", async (c) => {
    const formData = await c.req.formData()
    const file = formData.get("file")

    // バリデーション: ファイルサイズ、形式チェック
    // ...

    // ユニークなキーを生成
    const key = `cards/${nanoid()}.${extension}`

    // R2にアップロード
    await c.env.CARD_IMAGES.put(key, file.stream(), {
      httpMetadata: { contentType: file.type }
    })

    return c.json({ key }, 201)
  })
  .get("/:key{.+}", async (c) => {
    const key = c.req.param("key")
    const object = await c.env.CARD_IMAGES.get(key)

    if (!object) {
      return c.json({ error: "画像が見つかりません" }, 404)
    }

    const headers = new Headers()
    object.writeHttpMetadata(headers)
    headers.set("cache-control", "public, max-age=31536000, immutable")

    return new Response(object.body, { headers })
  })
```

#### バックエンドAPI（imageKey管理）

```typescript
// backend/src/routes/cards.ts
// imageKeyをDBに保存し、レスポンス時にimageUrlを生成
const getImagesBaseUrl = (c: Context<{ Bindings: Bindings }>) => {
  const isProduction = c.env.ENVIRONMENT === "production"
  return isProduction
    ? "https://images.policy-detective.starry-night.dev"
    : "http://localhost:3002"
}

const addImageUrl = (card: typeof schema.cards.$inferSelect, baseUrl: string) => {
  return {
    ...card,
    imageUrl: card.imageKey ? `${baseUrl}/${card.imageKey}` : null,
  }
}

export const getCards = async (c: Context<{ Bindings: Bindings }>) => {
  const db = drizzle(c.env.policy_detective_db, { schema })
  const cards = await db.select().from(schema.cards)
  const baseUrl = getImagesBaseUrl(c)

  return c.json(cards.map((card) => addImageUrl(card, baseUrl)))
}
```

#### 管理画面UI（ドラッグ&ドロップ）

```tsx
// admin/src/components/ImageUpload.tsx
export function ImageUpload({ imageKey, imageUrl, onUpload, onRemove }: ImageUploadProps) {
  const uploadImage = async (file: File) => {
    // バリデーション
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("ファイルサイズが大きすぎます（最大5MB）")
    }

    const formData = new FormData()
    formData.append("file", file)

    const response = await fetch(`${IMAGES_BASE_URL}/upload`, {
      method: "POST",
      body: formData,
    })

    const data = await response.json()
    onUpload(data.key)  // imageKeyを親コンポーネントに渡す
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    if (files[0]) uploadImage(files[0])
  }

  // ドラッグ&ドロップUI、プレビュー、削除ボタン等
}
```

#### カード管理画面での利用

```tsx
// admin/src/routes/cards.tsx
const [formData, setFormData] = useState({
  title: "",
  description: "",
  imageKey: null as string | null,  // imageKeyを保存
  isActive: true,
})

// フォーム内でImageUploadコンポーネントを使用
<ImageUpload
  imageKey={formData.imageKey}
  imageUrl={formData.imageKey ? `${IMAGES_BASE_URL}/${formData.imageKey}` : null}
  onUpload={(key) => setFormData({ ...formData, imageKey: key })}
  onRemove={() => setFormData({ ...formData, imageKey: null })}
/>
```

**重要なポイント**:
- DBには`imageKey`のみを保存（R2のファイルパス）
- APIレスポンス時に`imageUrl`を動的に生成
- 環境に応じてベースURLを切り替え（開発/本番）
- ドラッグ&ドロップとファイル選択の両方に対応
- クライアント側とサーバー側の両方でバリデーション

### ZIP一括アップロード実装パターン

管理画面では、ZIPファイルから複数のカードを一括追加する機能を実装しています。JSZipライブラリを使用してブラウザ上でZIPファイルを解析します。

#### ZIPファイルの構造

```
cards.zip
├── cards.json (または cards.csv)
└── images/
    ├── card1.jpg
    ├── card2.jpg
    └── ...
```

**cards.json の例:**
```json
[
  {
    "title": "ベーシックインカム",
    "description": "すべての国民に無条件で一定額の現金を支給する政策",
    "imagePath": "images/card1.jpg"
  }
]
```

**cards.csv の例:**
```csv
title,description,imagePath
ベーシックインカム,すべての国民に無条件で一定額の現金を支給する政策,images/card1.jpg
```

#### BulkCardUploadコンポーネント

```typescript
// admin/src/components/BulkCardUpload.tsx
import JSZip from "jszip"
import { client } from "../lib/client"

export function BulkCardUpload({ onComplete }: BulkCardUploadProps) {
  const processZipFile = async (file: File) => {
    // ZIPファイルを解析
    const zip = await JSZip.loadAsync(file)

    // cards.json または cards.csv を探す
    let cardsData: CardData[] = []
    const jsonFile = zip.file("cards.json")
    const csvFile = zip.file("cards.csv")

    if (jsonFile) {
      const jsonText = await jsonFile.async("text")
      cardsData = JSON.parse(jsonText) as CardData[]
    } else if (csvFile) {
      const csvText = await csvFile.async("text")
      cardsData = parseCSV(csvText)
    }

    // 各カードを処理
    for (const card of cardsData) {
      // 画像ファイルを取得
      const imageFile = zip.file(card.imagePath)
      const imageBlob = await imageFile.async("blob")

      // 画像をアップロード（imagesサービス）
      const formData = new FormData()
      formData.append("file", new File([imageBlob], "image.jpg"))

      const uploadResponse = await fetch(`${IMAGES_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
      })
      const uploadData = await uploadResponse.json()

      // カード情報を保存（バックエンドAPI）
      await client.admin.cards.$post({
        json: {
          title: card.title,
          description: card.description,
          imageKey: uploadData.key,
        },
      })
    }
  }
}
```

#### CSV解析ロジック

```typescript
function parseCSV(text: string): CardData[] {
  const lines = text.trim().split("\n")
  const header = lines[0].split(",").map((h) => h.trim())

  const titleIndex = header.indexOf("title")
  const descriptionIndex = header.indexOf("description")
  const imagePathIndex = header.indexOf("imagePath")

  const cards: CardData[] = []
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim())
    cards.push({
      title: values[titleIndex],
      description: values[descriptionIndex],
      imagePath: values[imagePathIndex],
    })
  }
  return cards
}
```

#### カード管理画面での利用

```tsx
// admin/src/routes/cards.tsx
import { BulkCardUpload } from "../components/BulkCardUpload"

function CardsPage() {
  const [isBulkUploadDialogOpen, setIsBulkUploadDialogOpen] = useState(false)

  const handleBulkUploadComplete = () => {
    queryClient.invalidateQueries({ queryKey: ["cards"] })
    setIsBulkUploadDialogOpen(false)
    toast.success("カードを一括アップロードしました")
  }

  return (
    <Dialog open={isBulkUploadDialogOpen} onOpenChange={setIsBulkUploadDialogOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="h-4 w-4 mr-2" />
          一括アップロード
        </Button>
      </DialogTrigger>
      <DialogContent>
        <BulkCardUpload onComplete={handleBulkUploadComplete} />
      </DialogContent>
    </Dialog>
  )
}
```

**重要なポイント**:
- JSZipでブラウザ上でZIPファイルを解析
- JSON/CSV両形式に対応
- 画像アップロードとカード作成を順次実行
- 進捗表示とエラーハンドリング（各カードの成功/失敗を個別表示）
- Hono RPC Clientによる型安全なAPI呼び出し
- エラー発生時もスキップして処理を継続

### WebSocket実装（Durable Objects）

政策探偵ゲームでは、リアルタイムの質問・回答機能にWebSocketを使用しています。Cloudflare Durable Objectsを活用して、ルームごとに独立したWebSocket接続を管理します。

#### Durable Objectsの設定

1. **wrangler.jsonc に設定を追加**

```jsonc
{
  "durable_objects": {
    "bindings": [
      {
        "name": "GAME_ROOM",
        "class_name": "GameRoom"
      }
    ]
  },
  "migrations": [
    {
      "tag": "v1",
      "new_sqlite_classes": ["GameRoom"]
    }
  ]
}
```

2. **worker-configuration.d.ts に型定義を追加**

```typescript
declare namespace Cloudflare {
  interface Env {
    policy_detective_db: D1Database;
    ASSETS: Fetcher;
    GAME_ROOM: DurableObjectNamespace;
  }
}
```

#### GameRoom Durable Object実装

```typescript
// backend/src/durable-objects/GameRoom.ts
import { DurableObject } from "cloudflare:workers"
import type { ClientMessage, ServerMessage } from "../types/websocket"

export class GameRoom extends DurableObject {
  private sessions: Map<string, PlayerSession>
  private gameState: GameState | null

  constructor(ctx: DurableObjectState, env: CloudflareBindings) {
    super(ctx, env)
    this.sessions = new Map()
    this.gameState = null
  }

  async fetch(request: Request): Promise<Response> {
    // WebSocketアップグレードのチェック
    const upgradeHeader = request.headers.get("Upgrade")
    if (!upgradeHeader || upgradeHeader !== "websocket") {
      return new Response("Expected Upgrade: websocket", { status: 426 })
    }

    // WebSocketペアを作成
    const webSocketPair = new WebSocketPair()
    const [client, server] = Object.values(webSocketPair)

    server.accept()

    // メッセージハンドラーを設定
    server.addEventListener("message", async (event: MessageEvent) => {
      const message = JSON.parse(event.data) as ClientMessage
      await this.handleMessage(playerId, message, server)
    })

    // クライアント側のWebSocketを返す
    return new Response(null, {
      status: 101,
      webSocket: client,
    })
  }

  // メッセージ処理、ブロードキャストなどの実装...
}
```

#### WebSocketエンドポイントの追加

```typescript
// backend/src/index.ts
import { Hono } from "hono"

// GameRoom Durable Objectをエクスポート
export { GameRoom } from "./durable-objects/GameRoom"

const app = new Hono<{ Bindings: CloudflareBindings }>()

const routes = app
  // ... 他のエンドポイント
  .get("/ws/:roomId", async (c) => {
    const upgradeHeader = c.req.header("Upgrade")
    if (!upgradeHeader || upgradeHeader !== "websocket") {
      return c.text("Expected Upgrade: websocket", 426)
    }

    const roomId = c.req.param("roomId")

    // Durable Objectのインスタンスを取得（ルームIDごとに異なる）
    const id = c.env.GAME_ROOM.idFromName(roomId)
    const stub = c.env.GAME_ROOM.get(id)

    // Durable Objectにリクエストを転送
    return stub.fetch(c.req.raw)
  })

export type AppType = typeof routes
```

#### WebSocketメッセージ型定義

```typescript
// backend/src/types/websocket.ts
export type MessageType =
  | "join"              // プレイヤー参加
  | "card_selected"     // カード選択
  | "question"          // 質問送信
  | "answer"            // 回答送信
  | "guess"             // 推理実行
  | "error"             // エラー通知

export interface JoinMessage {
  type: "join"
  userId: string // ユーザーの永続的なID
  displayName: string
}

export interface QuestionMessage {
  type: "question"
  questionText: string
}

export type ClientMessage =
  | JoinMessage
  | QuestionMessage
  // ... 他のメッセージ型

export type ServerMessage =
  | RoleAssignedNotification
  | QuestionNotification
  // ... 他の通知型
```

#### フロントエンドでのWebSocket接続

**⚠️ 重要な注意点：useEffectの依存配列**

WebSocket接続を管理するカスタムフック（`useGameWebSocket`）では、useEffectの依存配列に注意が必要です。コールバック関数（`onOpen`、`onClose`、`onError`）を依存配列に含めると、これらの関数が再作成されるたびにWebSocket接続が再確立され、**無限ループが発生します**。

**正しい実装方法**：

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

    ws.onclose = () => {
      setIsConnected(false)
      onCloseRef.current?.()  // Refから呼び出す
    }

    ws.onerror = (error) => {
      onErrorRef.current?.(error)  // Refから呼び出す
    }

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close()
      }
    }
  }, [roomId, displayName])  // コールバック関数を依存配列から除外
}
```

**ゲームプレイUIコンポーネント**：

```typescript
// frontend/src/components/game/GamePlay.tsx
export function GamePlay({ roomId, roomName, displayName, cards }: GamePlayProps) {
  const {
    isConnected,
    myRole,
    players,
    gameState,
    selectCard,
    askQuestion,
    answerQuestion,
    guessCard,
    disconnect,  // WebSocket切断用の関数
  } = useGameWebSocket({
    roomId,
    displayName,
    onClose: () => setShowDisconnectDialog(true),
  })

  // ルーム一覧に戻る際にWebSocket接続を明示的に切断
  const handleReturnToRoomList = useCallback(() => {
    disconnect()
    navigate({ to: "/rooms" })
  }, [disconnect, navigate])

  // レスポンシブレイアウト
  // PC: 左側に質問・回答、右側にカード一覧
  // スマホ: 上にカード一覧、下に質問・回答
  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <div className="flex-1 order-2 lg:order-1">
        <QuestionChat {...props} />
      </div>
      <div className="flex-1 order-1 lg:order-2">
        <CardGrid {...props} />
      </div>
    </div>
  )
}
```

**重要**: `disconnect`関数は必ずGamePlayコンポーネントのpropsとして渡す必要があります（`frontend/src/routes/rooms.$id.tsx:292`）。これを忘れると、ルーム一覧に戻る際にエラーが発生します。

#### テスト方法

1. 開発サーバーを起動:
   ```bash
   cd backend && bun run dev
   ```

2. テストページにアクセス:
   ```
   http://localhost:8787/test-websocket.html
   ```

3. 複数のブラウザタブで開いて、マルチプレイヤー機能をテスト

#### 重要な設計ポイント

**バックエンド（Durable Objects）**:
- **ルームごとの分離**: `idFromName(roomId)`により、各ゲームルームが独立したDurable Objectインスタンスを持つ
- **型安全性**: WebSocketメッセージの型定義を共有し、フロント・バック間で型安全な通信を実現
- **役割管理**: 政治家1人、探偵最大3人、観戦者無制限という役割を自動割り当て
- **状態管理**: Durable Object内でゲーム状態を保持し、接続中のすべてのプレイヤーにブロードキャスト
- **ゲーム状態フロー**: `matching` → `card_selecting` → `questioning` → `finished`
  - **重要**: カード選択後の状態は`"questioning"`であり、`"playing"`ではない（`backend/src/durable-objects/GameRoom.ts:405`）
  - この状態でのみ探偵が質問入力可能（`frontend/src/components/game/QuestionChat.tsx:76`で`gameStatus === "questioning"`をチェック）
- **エラーハンドリング**: 権限チェックとエラー通知で不正な操作を防止

**フロントエンド（ゲームプレイUI）**:
- **レスポンシブデザイン**:
  - PC: 左側に質問・回答チャット、右側にカード一覧を配置
  - スマホ: 上にカード一覧、下に質問・回答チャットを配置
- **リアルタイム更新**: WebSocketで受信したメッセージに応じてUIを即座に更新
- **接続状態管理**: 接続中/切断中の状態を表示し、切断時はリロードを促すダイアログを表示
- **役割別UI**: プレイヤーの役割（政治家/探偵/観戦者）に応じて適切なUIを表示
  - 政治家: カード選択、回答ボタン
  - 探偵: 質問入力、推理ボタン
  - 観戦者: 閲覧のみ
- **コンポーネント分離**: 各機能を独立したコンポーネントに分割（CardGrid、QuestionChat、PlayerList、ConnectionStatus）

#### ページリロード時の再接続機能（実装済み）

ページをリロードしても、プレイヤーの役割を維持したまま再接続できる仕組みを実装しています。

**仕組み**:
1. **ユーザーID管理**:
   - 初回アクセス時に`crypto.randomUUID()`でユーザーIDを生成
   - localStorageに永続化（キー: `policy-detective-user-id`）
   - `getUserId()`関数（`frontend/src/lib/userId.ts`）で管理

2. **JoinMessageの拡張**:
   ```typescript
   export interface JoinMessage {
     type: "join"
     userId: string // ユーザーの永続的なID
     displayName: string
   }
   ```

3. **バックエンドの再接続処理**（`GameRoom.handleJoin()`）:
   - `userId`で既存セッションを検索
   - 存在する場合は役割を維持したまま再接続
   - セッションIDとゲーム状態内のプレイヤーIDを更新
   - 他のプレイヤーに再参加を通知

4. **データベーススキーマ**:
   - `player_sessions`テーブルに`user_id`カラムを追加
   - マイグレーション: `backend/drizzle/migrations/0003_add_user_id.sql`

**利点**:
- 政治家がページをリロードしても、ゲームを継続可能
- ネットワーク切断後の復帰がスムーズ
- 役割の自動再割り当てを防止

#### プレイヤー離脱時のAI対戦モード自動切替（実装済み）

プレイヤーが切断した際に、5分後に自動的にAI対戦モードに切り替わる機能を実装しています。

**仕組み**:
1. **切断検知**:
   - `handleDisconnect()`: 政治家または全探偵が切断した場合を検知
   - AI対戦モードでない、かつゲーム終了していない場合のみタイマーを開始

2. **Durable Objects Alarmsの活用**:
   - `ctx.storage.setAlarm(Date.now() + 5 * 60 * 1000)` で5分後のアラームを設定
   - `alarm()` メソッドでタイマー発火時の処理を実装
   - ストレージに切断情報（`DisconnectTimerInfo`）を永続化

3. **再接続時のタイマーキャンセル**:
   - `handleJoin()`: プレイヤーが再接続または新規参加した場合
   - 該当する役割のタイマーをキャンセル（`cancelDisconnectTimer()`）
   - アラーム削除とストレージクリア

4. **AI追加**:
   - タイマー発火時に、切断した役割に応じてAI政治家またはAI探偵を追加
   - `isAiGame` フラグを `true` に設定し、AI対戦モードに移行
   - 既存のAI対戦機能（`addAiPolitician()`, `addAiDetective()`）を再利用

**WebSocketメッセージ**:
- `disconnect_timer_started`: タイマー開始通知（役割と待機時間300秒）
- `disconnect_timer_canceled`: タイマーキャンセル通知
- `room_converted_to_ai`: AI対戦モードへの変換通知（追加された役割）

**設計判断**:
- **5分の待機時間**: ネットワーク切断やブラウザクラッシュからの復旧に十分な時間を確保しつつ、他のプレイヤーの待ち時間を最小限に抑えるバランス
- **Durable Objects Alarmsの選択理由**: ポーリングや定期実行が不要で、効率的かつ正確なタイマー実装が可能
- **タイマーの上書き動作**: `setAlarm()`は既存のアラームを自動的に置き換えるため、明示的なキャンセル処理は不要
- **ストレージへの永続化**: Durable Objectが再起動してもタイマー情報を保持し、切断タイマーの信頼性を確保

**利点**:
- プレイヤーが一時的に切断しても、5分以内に再接続すればゲームを継続可能
- 5分経過後は自動的にAIプレイヤーが補充され、ゲームが進行可能
- 既存のAI対戦機能と統合され、一貫したゲーム体験を提供

**フロントエンド実装推奨事項**:
- `disconnect_timer_started`メッセージ受信時に、他のプレイヤーに通知UIを表示
- カウントダウンタイマーで残り時間を視覚化（オプション）
- `disconnect_timer_canceled`メッセージ受信時に通知を非表示
- `room_converted_to_ai`メッセージ受信時に、AI対戦モードへの切り替えを明示

## 📝 コーディング規約

1. **命名規則**
   - コンポーネント: PascalCase
   - 関数・変数: camelCase
   - 定数: UPPER_SNAKE_CASE
   - ファイル名: kebab-case（コンポーネント以外）

2. **フォーマット**
   - Biomeで自動フォーマット: `bun run format`
   - インデント: スペース2つ
   - セミコロン: なし（Biome設定に従う）

3. **TypeScript**
   - `any`型や`as`による型アサーション、`ts-ignore`による抑制は避ける
   - 明示的な型定義を優先
   - `strict: true`を維持

## 🔒 セキュリティ考慮事項

1. **環境変数**
   - シークレットは`.env`ファイルに保存（gitignoreに追加済み）
   - Cloudflare Workersの場合はWrangler secretsを使用

2. **CORS**
   - 本番環境では適切なオリジンを設定
   - 開発環境のみ`*`を許可

3. **バリデーション**
   - フロントエンドとバックエンド両方でバリデーション
   - Zodスキーマを共有して一貫性を保つ

4. **管理画面認証**
   - Discord Webhook経由の簡易認証システム
   - 開発環境: `backend/.dev.vars`に`DISCORD_WEBHOOK_URL`と`JWT_SECRET`を設定
   - 本番環境: `wrangler secret put DISCORD_WEBHOOK_URL`と`wrangler secret put JWT_SECRET`でシークレットを設定
   - 認証コードは8桁の英数字（大文字）で、15分の有効期限
   - 認証成功時にJWTトークンを発行し、localStorageで管理
5. **管理者API認証（実装済み）**
   - **認証フロー**:
     1. ユーザーが管理画面にアクセス
     2. Discord Webhookで8桁の認証コードを送信
     3. ユーザーが認証コードを入力
     4. バックエンドがJWTトークン（7日間有効）を発行
     5. 以降のAPI呼び出しにJWTトークンを使用
   - **エンドポイント**:
     - `/auth/request-code`: 認証コード生成・送信（未保護）
     - `/auth/verify-code`: 認証コード検証・JWTトークン発行（未保護）
     - `/auth/verify-token`: JWTトークン検証（未保護）
     - `/admin/*`: 管理者API（JWT認証で保護）
   - **環境変数**:
     ```bash
     # backend/.dev.vars
     JWT_SECRET=your_jwt_secret_key_at_least_64_characters_long
     DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/your_webhook_url
     GEMINI_API_KEY=your_gemini_api_key_here  # AI対戦機能用
     ```
   - **本番環境の設定**:
     ```bash
     # Cloudflare Workers Secretsとして設定
     cd backend
     wrangler secret put JWT_SECRET
     wrangler secret put DISCORD_WEBHOOK_URL
     wrangler secret put GEMINI_API_KEY  # AI対戦機能を使用する場合
     ```
   - 管理画面のクライアント（`admin/src/lib/client.ts`）は自動的に`Authorization: Bearer <token>`ヘッダーを付与
   - JWT認証ミドルウェア: `backend/src/middleware/jwtAuth.ts`

## 🗄️ データベーススキーマ詳細

現在実装されているテーブル（`backend/src/db/schema.ts`）：

### cards（カード情報）
- ゲームで使用する政策カードを管理
- 管理画面から追加・編集・削除可能（画像アップロード機能含む）
- **画像管理**:
  - `imageKey`: R2のファイルキー（例: `cards/abc123.jpg`）をDBに保存
  - `imageUrl`: レスポンス時に動的生成（`{IMAGES_BASE_URL}/{imageKey}`）
  - 旧`imageUrl`カラムは移行期間中のみ保持
- フィールド: id, title, description, imageUrl（非推奨）, imageKey, isActive, createdAt, updatedAt

### rooms（ゲームルーム）
- プレイヤーが集まるゲームルーム
- 公開/パスワード保護の設定
- 部屋作成者（政治家または探偵）の管理
- **AI対戦モード**: `isAiGame`フラグでAI対戦を識別
- **ホストの役職**: `hostRole`フィールド（スキーマには含まれないが、AI対戦時のセッション作成に使用）
- ゲームの段階的な状態管理（matching, card_selecting, playing, finished）
- フィールド: id, name, hostPlayerId, isPublic, password, maxPlayers, status, isAiGame, createdAt, closedAt

### roomCards（部屋カード中間テーブル）
- 各部屋で使用する11枚のカードを管理
- 部屋作成時にアクティブなカードから自動的にランダム選択（Fisher-Yatesシャッフル）
- フィールド: id, roomId, cardId, createdAt

### games（ゲーム記録）
- 各ゲームの詳細情報と結果
- 勝敗、質問履歴などを記録
- フィールド: id, roomId, selectedCardId, politicianPlayerId, detectivePlayerIds, questionsCount, result, guessedCardId, startedAt, finishedAt

### questions（質問・回答履歴）
- ゲーム中の質問と政治家の回答
- 回答は4段階（yes, probably_yes, probably_no, no）
- フィールド: id, gameId, questionNumber, questionText, askerPlayerId, answer, answeredAt, createdAt

### playerSessions（プレイヤーセッション）
- WebSocket接続中のプレイヤー情報
- 役割（politician, detective, spectator）を管理
- ホスト（部屋作成者）フラグ
- フィールド: id, roomId, userId, displayName, role, isHost, isConnected, connectedAt, disconnectedAt

### adminLogs（管理ログ）
- 管理画面のアクセスログ
- すべての操作履歴を記録
- フィールド: id, action, details, ipAddress, userAgent, createdAt

### authCodes（認証コード）
- Discord Webhook経由の管理画面認証コードを管理
- 8桁の英数字（大文字）コード、15分の有効期限
- 一度使用されると使用済みフラグが立つ
- フィールド: id, code, isUsed, expiresAt, usedAt, createdAt

### AI対戦機能の実装パターン

政策探偵ゲームでは、Google Gemini 2.0 Flash APIを使用したAI対戦機能を実装しています。AIプレイヤーは既存のWebSocketシステムに統合され、通常のプレイヤーと同じように振る舞います。

#### Gemini AI統合（backend/src/lib/gemini.ts）

```typescript
import { generateObject } from "ai"
import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { z } from "zod"
import type * as schema from "../db/schema"

/**
 * Gemini APIを使用してAI政治家の回答を生成
 */
export async function generateAiPoliticianAnswer(params: {
  apiKey: string
  selectedCard: typeof schema.cards.$inferSelect
  questionText: string
  previousQuestions: Array<{ questionText: string; answer: string }>
}): Promise<"yes" | "probably_yes" | "probably_no" | "no"> {
  const { apiKey, selectedCard, questionText, previousQuestions } = params

  const google = createGoogleGenerativeAI({ apiKey })
  const model = google("gemini-flash-latest")

  const answerSchema = z.object({
    answer: z.enum(["yes", "probably_yes", "probably_no", "no"]),
    reasoning: z.string().optional(),
  })

  const systemPrompt = `あなたは「政策探偵」というゲームの政治家役AIです。
選ばれたカードについて、質問に対して正直に回答してください。

【選ばれたカード】
タイトル: ${selectedCard.title}
説明: ${selectedCard.description}

【回答ルール】
- yes: 完全に当てはまる
- probably_yes: おそらく当てはまる
- probably_no: おそらく当てはまらない
- no: 完全に当てはまらない`

  const { object } = await generateObject({
    model,
    schema: answerSchema,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: questionText },
    ],
  })

  return object.answer
}

/**
 * AI探偵の質問生成と推理実行も同様に実装
 */
export async function generateAiDetectiveQuestion(params: {...}): Promise<string> {
  // 戦略的な質問生成ロジック
}

export async function generateAiDetectiveGuess(params: {...}): Promise<number> {
  // Q&A履歴に基づく論理的な推理
}
```

#### GameRoom Durable Objectとの統合

```typescript
// backend/src/durable-objects/GameRoom.ts
export class GameRoom extends DurableObject {
  private isAiGame: boolean = false
  private aiPoliticianId: string | null = null
  private aiDetectiveId: string | null = null

  /**
   * AI政治家をゲームに追加
   */
  private async addAiPolitician(): Promise<void> {
    const aiPlayerId = `ai-politician-${crypto.randomUUID()}`
    this.aiPoliticianId = aiPlayerId

    // AI政治家のセッションを作成（DBとメモリ両方）
    await this.db.insert(schema.playerSessions).values({
      id: crypto.randomUUID(),
      roomId: this.roomId,
      userId: aiPlayerId,
      displayName: "AI政治家",
      role: "politician",
      isHost: false,
      isConnected: true,
    })

    // 全プレイヤーに通知
    this.broadcast({ type: "player_joined", player: {...} })
  }

  /**
   * AIによる自動カード選択
   */
  private async handleAiCardSelection(): Promise<void> {
    // ランダムにカードを選択（AIバイアスを排除）
    const randomIndex = Math.floor(Math.random() * this.availableCards.length)
    const selectedCard = this.availableCards[randomIndex]

    // 通常のカード選択フローを実行
    await this.handleCardSelection(this.aiPoliticianId!, selectedCard.id)
  }

  /**
   * AI政治家による自動回答
   */
  private async handleAiAnswer(questionId: string): Promise<void> {
    const question = this.gameState!.questions.find(q => q.id === questionId)

    // Gemini APIを呼び出して回答を生成
    const answer = await generateAiPoliticianAnswer({
      apiKey: this.env.GEMINI_API_KEY,
      selectedCard: this.gameState!.selectedCard,
      questionText: question.text,
      previousQuestions: this.gameState!.questions.slice(0, -1),
    })

    // 通常の回答フローを実行
    await this.handleAnswer(this.aiPoliticianId!, questionId, answer)
  }

  /**
   * AI探偵による自動質問と推理も同様に実装
   */
  private async handleAiDetectiveQuestion(): Promise<void> {...}
  private async handleAiDetectiveGuess(): Promise<void> {...}
}
```

#### フロントエンド（役職選択ダイアログ）

```typescript
// frontend/src/components/RoleSelectionDialog.tsx
export function RoleSelectionDialog({ open, onOpenChange }: Props) {
  const [isAiMode, setIsAiMode] = useState(false)
  const [role, setRole] = useState<Role | null>(null)

  const handleSubmit = async () => {
    if (role === "politician") {
      // 政治家として部屋を作成
      const response = await client.rooms.$post({
        json: {
          hostPlayerId: userId,
          displayName: displayName.trim(),
          withPassword: isAiMode ? false : withPassword,
          isAiGame: isAiMode,
          hostRole: "politician",
        },
      })
    } else if (isAiMode) {
      // AI対戦モード：探偵として部屋を作成
      const response = await client.rooms.$post({
        json: {
          hostPlayerId: userId,
          displayName: displayName.trim(),
          isAiGame: true,
          hostRole: "detective",
        },
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* 政治家選択時 */}
      {role === "politician" && (
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="politicianAiMode"
              checked={isAiMode}
              onCheckedChange={(checked) => setIsAiMode(checked as boolean)}
            />
            <Label htmlFor="politicianAiMode">🤖 AI対戦モード</Label>
          </div>
          {isAiMode ? (
            <p>AI探偵と対戦します。すぐにゲームを開始できます。</p>
          ) : (
            <Checkbox id="withPassword" /* パスワード保護オプション */ />
          )}
        </div>
      )}

      {/* 探偵選択時も同様 */}
    </Dialog>
  )
}
```

#### 重要な設計ポイント

**AIプレイヤーの統合方法**:
- AIプレイヤーは通常のプレイヤーと同じように`playerSessions`テーブルに登録
- ダミーのWebSocket接続を持ち、サーバー側で自動的にアクションを実行
- 既存のゲームフローを最大限再利用し、最小限の変更で実装

**型安全なAI応答**:
- Vercel AI SDKの`generateObject`を使用してZodスキーマによる構造化出力を実現
- AIの応答が必ず期待される型（yes/probably_yes/probably_no/no）に準拠
- エラー時のフォールバック処理も実装

**カード選択のランダム化**:
- AI政治家の正解カードはランダム選択（`Math.random()`）
- AIに選ばせると特定のカードに偏る可能性があるため、意図的にランダム化
- 公平なゲームプレイを保証

**環境変数の設定**:
```bash
# backend/.dev.vars
GEMINI_API_KEY=your_gemini_api_key_here

# 本番環境
wrangler secret put GEMINI_API_KEY
```

**利点**:
- 1人でもゲームプレイ可能（練習やテストに最適）
- 既存のWebSocketシステムと完全に統合
- AI政治家とAI探偵の両方をサポート
- 最小限のコード変更で実装完了

## 📚 参考リソース

### 公式ドキュメント
- [TanStack Router](https://tanstack.com/router)
- [Hono](https://hono.dev/)
- [Hono RPC ガイド](https://hono.dev/docs/guides/rpc)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Cloudflare D1](https://developers.cloudflare.com/d1/)
- [Cloudflare R2](https://developers.cloudflare.com/r2/) - オブジェクトストレージ
- [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Durable Objects - WebSockets](https://developers.cloudflare.com/durable-objects/examples/websocket-server/)
- [Drizzle ORM](https://orm.drizzle.team/)
- [Drizzle + Cloudflare D1](https://orm.drizzle.team/docs/connect-cloudflare-d1)
- [Google AI Studio](https://aistudio.google.com/) - Gemini APIキー取得
- [Gemini API](https://ai.google.dev/) - Google Gemini AI
- [Vercel AI SDK](https://sdk.vercel.ai/) - 構造化出力とAI統合
- [shadcn/ui](https://ui.shadcn.com/)
- [Bun](https://bun.sh/docs)
- [nanoid](https://github.com/ai/nanoid) - ユニークID生成

### プロジェクト内ドキュメント
- [README.md](./README.md) - プロジェクト概要
- [docs/要件.md](./docs/要件.md) - 要件定義
- [backend/README.md](./backend/README.md) - バックエンドAPI詳細

---

このガイドを参照しながら開発を進めてください。データベーススキーマ、API実装、型安全性など、すべての情報を活用して効率的な開発を行ってください。