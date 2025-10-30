# 政策探偵（Policy Detective）

カードゲーム「政策探偵」のオンライン版です。プレイヤーが「探偵」と「政治家」に分かれ、政治家役が決めたカードを探偵役が3回の質問で当てるゲームです。

## 🎮 ゲーム概要

- **プレイ人数**: 2人以上（政治家役1人 + 探偵役1〜3人）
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
  - カード情報管理（追加、編集、削除）
  - 統計情報の表示
  - アクセスログの確認
  - Discord Webhook認証

- **バックエンド**
  - 🔥 [Hono](https://hono.dev/) - 軽量で高速なWebフレームワーク
  - ☁️ Cloudflare Workers - エッジコンピューティング
  - 🗄️ [Cloudflare D1](https://developers.cloudflare.com/d1/) - SQLiteベースのサーバーレスDB
  - 🔄 [Drizzle ORM](https://orm.drizzle.team/) - TypeScript型安全なORM
  - 🔗 [Hono RPC](https://hono.dev/docs/guides/rpc) - 型安全なAPI通信
  - 🔌 Durable Objects（予定） - WebSocket通信

- **画像ホスティング（images/）**
  - 📦 Cloudflare R2 - オブジェクトストレージ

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

### 3. 開発サーバーを起動

```bash
bun run dev
```

これにより以下が起動します：
- フロントエンド: http://localhost:3000
- バックエンド: http://localhost:8787（ポートは変動する可能性あり）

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
├── admin/                 # 管理画面（予定）
│   └── ...                # 管理者用インターフェース
│
├── backend/               # バックエンドAPI
│   ├── src/
│   │   ├── index.ts       # Honoアプリケーションのエントリー
│   │   └── db/
│   │       └── schema.ts  # Drizzleスキーマ定義
│   ├── drizzle/           # マイグレーションファイル
│   ├── drizzle.config.ts  # Drizzle設定
│   ├── wrangler.jsonc     # Cloudflare Workers設定
│   └── package.json
│
├── images/                # 画像ホスティングサーバー（予定）
│   └── ...                # Cloudflare R2連携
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

- **cards**: 政策カード情報（タイトル、説明、画像URL）
- **rooms**: ゲームルーム（公開/非公開、パスワード）
- **games**: ゲーム記録（選択カード、勝敗、質問履歴）
- **questions**: 質問・回答履歴（質問内容、回答、質問者）
- **playerSessions**: プレイヤーセッション（接続状態、役割）
- **adminLogs**: 管理画面アクセスログ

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

- `GET /` - APIバージョン情報
- `GET /health` - ヘルスチェック
- `GET /cards` - カード一覧取得
- `POST /cards` - 新規カード作成
- `GET /rooms` - ルーム一覧取得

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

- [ ] WebSocket通信（Cloudflare Durable Objects）
- [ ] ルーム作成・参加機能
- [ ] ゲームロジックの実装
- [ ] リアルタイム質問・回答機能
- [ ] 管理画面の実装
- [ ] Discord Webhook認証
- [ ] 画像ホスティングサーバー（Cloudflare R2）
- [ ] 統計情報の表示
- [ ] モバイル対応

## 📚 参考リソース

- [要件定義](./docs/要件.md)
- [バックエンドREADME](./backend/README.md)
- [AIアシスタント向けガイド](./CLAUDE.md)

## 📄 ライセンス

MIT
