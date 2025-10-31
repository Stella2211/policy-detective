# 政策探偵（Policy Detective）

カードゲーム「政策探偵」のオンライン版です。プレイヤーが「探偵」と「政治家」に分かれ、政治家役が決めたカードを探偵役が3回の質問で当てるゲームです。

## 🎮 ゲーム概要

- **プレイ人数**: 2人以上（政治家役1人 + 探偵役1〜3人）
- **カードの仕様**:
  - カードプールには約40枚の政策カードが存在
  - 各ゲームでは部屋作成時にランダムに11枚を重複なしで選択
  - 選択されたカードはDBに保存され、そのゲームで使用される
- **ゲームの流れ**:
  1. 政治家役がカードを1枚選ぶ
  2. 探偵役が3回の質問を通じて、選ばれたカードを推理する
  3. 探偵役は選ばれたカードを当てる（3回しなくても良い）
  4. 正解すれば探偵役の勝ち、不正解なら政治家役の勝ち
- **回答形式**: 「はい」「多分そう」「多分違う」「いいえ」の4段階

## 🚀 技術スタック

- **フロントエンド（一般ユーザー用）**
  - ⚡ [TanStack Start](https://tanstack.com/router) - 型安全なルーティング
  - ⚛️ React 19
  - 🎨 Tailwind CSS v4 + [shadcn/ui](https://ui.shadcn.com/)
  - 📦 [TanStack Query](https://tanstack.com/query) - データフェッチング
  - 🔌 WebSocket（予定） - リアルタイム通信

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
  - 🔌 Durable Objects（予定） - WebSocket通信

- **画像ホスティング（images/）**（実装済み）
  - 🔥 [Hono](https://hono.dev/) - 軽量なAPIサーバー
  - 📦 Cloudflare R2 - オブジェクトストレージ（カード画像保存）
  - ☁️ Cloudflare Workers - エッジコンピューティング
  - 🖼️ 画像アップロード（5MB制限、PNG/JPG/WEBP/GIF対応）
  - 🔐 ユニークなファイルキー生成（nanoid使用）

- **開発環境**
  - 🐰 [Bun](https://bun.com) - 高速なJavaScriptランタイム
  - 📦 Bunワークスペースによるモノレポ管理
  - 🔧 TypeScript - 完全な型サポート
  - 🎯 Biome - 高速なフォーマッター/リンター
  - 🚀 GitHub Actions - CI/CD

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

### 5. 開発サーバーを起動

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
│   │   └── db/
│   │       └── schema.ts  # Drizzleスキーマ定義
│   ├── drizzle/           # マイグレーションファイル
│   ├── drizzle.config.ts  # Drizzle設定
│   ├── wrangler.jsonc     # Cloudflare Workers設定
│   └── package.json
│
├── images/                # 画像ホスティングサーバー
│   ├── src/
│   │   └── index.ts       # Cloudflare R2連携API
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
- **rooms**: ゲームルーム（公開/非公開、パスワード）
- **roomCards**: 部屋カード中間テーブル（各部屋で使用する11枚のカードを管理）
- **games**: ゲーム記録（選択カード、勝敗、質問履歴）
- **questions**: 質問・回答履歴（質問内容、回答、質問者）
- **playerSessions**: プレイヤーセッション（接続状態、役割）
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
- `GET /rooms` - ルーム一覧取得
- `POST /rooms` - ルーム作成
- `GET /rooms/:id` - ルーム詳細取得
- `POST /rooms/:id/join` - ルームに参加
- `DELETE /rooms/:id` - ルーム削除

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
- `GET /admin/stats` - 統計情報取得
- `GET /admin/logs` - 管理ログ一覧取得
- `POST /admin/logs` - 管理ログ記録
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

## 📝 利用可能なスクリプト

### ルートディレクトリ

- `bun run dev` - フロントエンドとバックエンドを同時起動
- `bun run check` - TypeScriptの型チェック
- `bun run format` - コードフォーマット（Biome）

### フロントエンド（`frontend/`）

- `bun run dev` - 開発サーバー起動（ポート3000）
- `bun run build` - プロダクションビルド
- `bun run serve` - ビルドしたアプリのプレビュー
- `bun run test` - テスト実行
- `bun run format` - コードフォーマット（Biome）

### バックエンド（`backend/`）

- `bun run dev` - Wrangler開発サーバー起動
- `bun run deploy` - Cloudflare Workersへデプロイ
- `bun run cf-typegen` - Cloudflareバインディングの型生成
- `bun run db:generate` - マイグレーション生成
- `bun run db:migrate:local` - ローカルDBにマイグレーション適用
- `bun run db:migrate:prod` - 本番DBにマイグレーション適用
- `bun run db:studio` - Drizzle Studioでデータベースを確認

## 🚀 デプロイ

### バックエンド（Cloudflare Workers）

1. `wrangler`にログイン

```bash
cd backend
bunx wrangler login
```

2. D1データベースのマイグレーションを本番環境に適用

```bash
bun run db:migrate:prod
```

3. デプロイ実行

```bash
bun run deploy
```

本番環境: `api.policy-detective.starry-night.dev`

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
- [ ] WebSocket通信（Cloudflare Durable Objects）
- [ ] リアルタイム質問・回答機能
- [ ] フロントエンドのゲーム画面実装
- [ ] モバイル対応

## 📚 参考リソース

- [要件定義](./docs/要件.md)
- [バックエンドREADME](./backend/README.md)
- [AIアシスタント向けガイド](./CLAUDE.md)

## 📄 ライセンス

MIT
