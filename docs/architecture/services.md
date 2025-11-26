# 各サービスの詳細

## フロントエンド (`/frontend`)

**リファクタリング状況**: 2025-11-04完了

### 技術スタック
- TanStack Start: ファイルベースの型安全なルーティング
- React 19: 最新のReactフレームワーク
- Tailwind CSS v4 + shadcn/ui: スタイリングとUIコンポーネント
- TanStack Query: サーバーステート管理
- Vite: 開発サーバーとビルドツール

### アーキテクチャ原則
- Single Responsibility Principle: 各ファイルが単一の責任を持つ
- ファイルサイズ制限: ほぼ全てのファイルが200行以下
- DRY原則: 重複コードを排除
- 完全な型安全性: `any`や`as`を使用しない

### 主要コンポーネント
詳細なファイル構造は`frontend/README.md`を参照。

**重要なファイル**:
- `src/routes/rooms.$id.tsx` - ゲームルーム（244行）
- `src/components/RoleSelectionDialog.tsx` - 役職選択（154行）
- `src/hooks/useGameWebSocket.ts` - WebSocket管理（217行）
- `src/lib/websocket-message-handlers.ts` - メッセージハンドリング（229行）

### 詳細
→ [frontend/README.md](../../frontend/README.md)

---

## バックエンド (`/backend`)

**リファクタリング状況**: 2025-11-02完了（1ファイル1エンドポイント原則）

### 技術スタック
- Hono: 軽量・高速なWebフレームワーク
- Cloudflare Workers: エッジコンピューティング対応
- Cloudflare D1: SQLiteベースのサーバーレスデータベース
- Drizzle ORM: TypeScript型安全なORM
- Wrangler: Cloudflare CLIツール

### 特殊機能
- **Durable Objects**: WebSocket通信によるリアルタイムゲーム進行
  - `GameRoom`: ゲームルーム管理
  - `MatchmakingQueue`: マッチング待機管理
- **Google Gemini 2.0 Flash API**: AI対戦機能
  - `generateAiPoliticianAnswer`: AI政治家の質問回答
  - `generateAiDetectiveQuestion`: AI探偵の質問生成
  - `generateAiDetectiveGuess`: AI探偵の推理実行
- **Vercel AI SDK**: 構造化出力によるAI応答生成
- **Zod + @hono/zod-validator**: 入力値バリデーション

### ディレクトリ構造
```
backend/src/
├── index.ts                    # エントリーポイント
├── lib/                        # 共通ライブラリ
│   ├── factory.ts              # Honoファクトリー
│   ├── types.ts                # 共通型定義
│   ├── database.ts             # DB接続ヘルパー
│   ├── images.ts               # 画像URL生成
│   ├── auth-code.ts            # 認証コード生成・送信
│   ├── gemini.ts               # Gemini AI機能
│   ├── request-helpers.ts      # IPアドレス・User-Agent取得
│   └── game-room/              # GameRoom Durable Object共通ライブラリ
├── routes/                     # エンドポイント（1ファイル1関数）
│   ├── general/                # 汎用API
│   ├── cards/                  # カード関連API
│   ├── rooms/                  # ルーム関連API
│   ├── auth/                   # 認証関連API
│   ├── admin/                  # 管理画面用API
│   └── websocket/              # WebSocket接続
├── middleware/                 # ミドルウェア
│   └── jwtAuth.ts              # JWT認証
├── schemas/                    # Zodバリデーションスキーマ
├── durable-objects/            # Durable Objects実装
│   ├── GameRoom.ts             # ゲームルーム
│   └── MatchmakingQueue.ts     # マッチング待機
├── utils/                      # ユーティリティ
├── types/                      # 型定義
└── db/                         # データベース
    └── schema.ts               # Drizzleスキーマ定義
```

### 重要な実装パターン
- **createFactory**: 完全な型推論を実現
- **1ファイル1エンドポイント**: 平均30行、最大113行
- **共通ライブラリ**: `lib/`ディレクトリに共通ロジックを集約（Single Source of Truth）

### 詳細
→ [backend/README.md](../../backend/README.md)
→ [API仕様](../api/endpoints.md)
→ [WebSocketプロトコル](../api/websocket-protocol.md)

---

## 管理画面 (`/admin`)

**リファクタリング状況**: 2025-11-04完了

### 技術スタック
- TanStack Start: フロントエンドと同じスタック
- React 19 + Tailwind CSS v4 + shadcn/ui: UIコンポーネント

### 主要機能
- **Discord Webhook + JWT認証**
  - 簡易認証システム（8桁の英数字コード、15分有効期限）
  - Discord Webhookで認証コードを送信
  - JWT トークンによる認証状態管理（7日間有効）
  - `AuthGateコンポーネント` (`admin/src/components/AuthGate.tsx`)
- **カード情報管理**（追加、編集、削除）
- **画像アップロード機能**
  - ドラッグ&ドロップ対応
  - プレビュー表示
  - ファイルサイズ・形式チェック（5MB、PNG/JPG/WEBP/GIF）
  - `ImageUploadコンポーネント` (`admin/src/components/ImageUpload.tsx`)
- **ZIP一括アップロード機能**
  - ZIPファイルから複数のカードを一括追加
  - JSON/CSV形式のカードデータに対応
  - 画像の自動アップロード
  - 進捗表示とエラーハンドリング
  - `BulkCardUploadコンポーネント` (`admin/src/components/BulkCardUpload.tsx`)
  - JSZipによるブラウザ上でのZIP解析
- **ルーム管理**
  - ルーム一覧表示（`admin/src/routes/rooms.index.tsx`）
    - フィルタリング機能（ステータス、AI対戦、作成日範囲）
    - マッチ件数表示
  - ルーム詳細画面（`admin/src/routes/rooms.$roomId.tsx`）
    - ルーム基本情報（ステータス、結果、日時）
    - プレイヤー一覧（役職、接続状態、ホストフラグ）
    - 使用カード一覧（正解カード・推理カードをハイライト）
    - 質問と回答履歴
    - チャット履歴
  - マッチング中止機能
  - ルーム削除機能
- **統計情報の表示**
- **アクセスログの確認**

### アーキテクチャ原則
- Single Responsibility Principle: 各ファイルが単一の責任を持つ
- ファイルサイズ制限: 最大331行（主要コンポーネントは100-200行以内）
- DRY原則: 重複コードを完全に排除
- 完全な型安全性: `any`や`as`を使用しない

### 詳細
→ [admin/README.md](../../admin/README.md)
→ [認証](../api/authentication.md)

---

## 画像ホスティング (`/images`)

**リファクタリング状況**: 2025-11-04完了

### 技術スタック
- Cloudflare R2: オブジェクトストレージ
- Hono: 軽量なAPIサーバー
- nanoid: ユニークなファイルキー生成
- Zod + @hono/zod-validator: ファイル形式・サイズバリデーション

### アーキテクチャ原則
- backendと同じfactory構造にリファクタリング済み
- 1ファイル1エンドポイントの原則
- lib/にfactory.tsとtypes.tsを配置
- routes/に各エンドポイントを分離（`get-root.ts`、`upload.ts`、`get-image.ts`）
- 完全な型安全性とDRY原則の遵守

### エンドポイント
- `POST /upload`: 画像アップロード、ファイルキーを返す（5MB制限、JPEG/PNG/WEBP/GIF対応）
- `GET /:key`: ファイルキーから画像を取得

### ポート
- 開発環境: 3002

### 画像管理フロー
1. 管理画面から画像をアップロード
2. 画像サービスがR2に保存し、`imageKey`を返却
3. バックエンドDBに`imageKey`を保存
4. レスポンス時に`imageUrl`を動的生成（`{IMAGES_BASE_URL}/{imageKey}`）

### 詳細
→ [images/README.md](../../images/README.md)

---

## サービス間の連携

### フロントエンド ↔ バックエンド
- **Hono RPC Client**: 型安全なAPI呼び出し
- **WebSocket**: リアルタイム通信（Durable Objects経由）
- ファイル: `frontend/src/lib/client.ts`

### 管理画面 ↔ バックエンド
- **Hono RPC Client + JWT認証**: `Authorization: Bearer <token>`ヘッダー
- ファイル: `admin/src/lib/client.ts`

### 管理画面 ↔ 画像サービス
- **FormData**: 画像アップロード
- **REST API**: 画像取得

### バックエンド ↔ データベース
- **Drizzle ORM**: 型安全なクエリ実行
- ファイル: `backend/src/db/schema.ts`

### バックエンド ↔ 画像サービス
- **imageKey管理**: DBに保存、レスポンス時にURL生成
- ファイル: `backend/src/lib/images.ts`
