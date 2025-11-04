# アーキテクチャ概要

## モノレポ構成

### ワークスペース管理
- **Bunワークスペース**を使用して4つのサービスを管理
  - `frontend`: ゲームUIとプレイヤー体験
  - `backend`: API、WebSocket、データベース
  - `admin`: 管理画面
  - `images`: 画像ホスティング

### 開発環境
```bash
# 全サービスを同時起動
bun run dev

# 全サービスの型チェック
bun run check

# 個別サービスのチェック
bun run check:frontend
bun run check:backend
bun run check:admin
bun run check:images
```

### ポート構成
| サービス | ポート | 用途 |
|---------|--------|------|
| frontend | 3000 | ゲームUI |
| backend | 8787 | API、WebSocket |
| admin | 3001 | 管理画面 |
| images | 3002 | 画像サーバー |

## 技術スタック

### フロントエンド共通
- **TanStack Start**: ファイルベースの型安全なルーティング
- **React 19**: 最新のReactフレームワーク
- **Tailwind CSS v4 + shadcn/ui**: スタイリングとUIコンポーネント
- **TanStack Query**: サーバーステート管理
- **Vite**: 開発サーバーとビルドツール

### バックエンド共通
- **Hono**: 軽量・高速なWebフレームワーク
- **Cloudflare Workers**: エッジコンピューティング
- **Cloudflare D1**: SQLiteベースのサーバーレスデータベース
- **Drizzle ORM**: TypeScript型安全なORM
- **Zod + @hono/zod-validator**: 入力値バリデーション

### 特殊機能
- **Durable Objects**: WebSocket通信によるリアルタイムゲーム進行
- **Google Gemini 2.0 Flash API**: AI対戦機能
- **Vercel AI SDK**: 構造化出力によるAI応答生成
- **Cloudflare R2**: オブジェクトストレージ（画像）

## アーキテクチャ原則

### 共通原則
1. **Single Responsibility Principle**: 各ファイルが単一の責任を持つ
2. **ファイルサイズ制限**: ほぼ全てのファイルが200行以下
3. **DRY原則**: 重複コードを排除
4. **完全な型安全性**: `any`や`as`を使用しない

### 型安全性の確保
- バックエンドの型定義（`AppType`）をエクスポート
- フロントエンドでは`hono/client`の`hc`関数で型を適用
- TanStack Routerのファイルベースルーティング
- Drizzle ORMによるデータベース操作の型安全性

### コード構成パターン

#### バックエンド（factoryパターン）
```
backend/src/
├── lib/
│   ├── factory.ts      # 共通ファクトリー設定
│   ├── types.ts        # 共通型定義
│   └── database.ts     # DB接続ヘルパー
├── routes/
│   └── cards/
│       ├── get-cards.ts    # 1ファイル1エンドポイント
│       ├── create-card.ts
│       └── index.ts        # エクスポート統合
└── schemas/
    └── cards.ts        # Zodバリデーションスキーマ
```

#### フロントエンド（コンポーネント分離）
```
frontend/src/
├── routes/             # ページコンポーネント
├── components/
│   ├── ui/            # shadcn/uiコンポーネント
│   └── game/          # 機能別コンポーネント
├── hooks/             # カスタムフック
├── lib/               # ユーティリティ関数
└── types/             # 型定義
```

## テスト環境

### 共通ツール
- **Vitest v3.0.5**: モダンで高速なテストフレームワーク
- **@cloudflare/vitest-pool-workers**: Cloudflare Workers環境でのテスト実行（backend/images）
- **@testing-library/react**: Reactコンポーネントのテスト（frontend/admin）

### テストファイルの配置
- テストファイルは実装ファイルと同じディレクトリに配置
- 命名規則: `*.test.ts` または `*.test.tsx`
- 例: `src/routes/cards.ts` → `src/routes/cards.test.ts`

### テスト哲学（重要）
**副作用の少ないテストのみを作成する**という原則を採用。詳細は[テスト哲学](../testing/philosophy.md)を参照。

## データフロー

### リクエストフロー
```
フロントエンド
  ↓ (Hono RPC Client)
バックエンド (Cloudflare Workers)
  ↓ (Drizzle ORM)
Cloudflare D1 (SQLite)
```

### WebSocketフロー
```
フロントエンド (useGameWebSocket)
  ↔ (WebSocket)
バックエンド (Durable Objects - GameRoom)
  ↔ (SQL)
Cloudflare D1
```

### 画像アップロードフロー
```
管理画面
  ↓ (FormData)
画像サーバー (images)
  ↓ (R2 API)
Cloudflare R2 (オブジェクトストレージ)
  ↓ (imageKey)
バックエンド DB (D1)
```

## デプロイ構成

### 本番環境
- **フロントエンド/管理画面**: Cloudflare Pages
- **バックエンド/画像サービス**: Cloudflare Workers
- **データベース**: Cloudflare D1
- **ストレージ**: Cloudflare R2

### 環境変数管理
- 開発環境: `.dev.vars`ファイル（各サービスディレクトリ）
- 本番環境: `wrangler secret put`でシークレットを設定

詳細は各サービスのREADME.mdを参照：
- [フロントエンド](../../frontend/README.md)
- [バックエンド](../../backend/README.md)
- [管理画面](../../admin/README.md)
- [画像サービス](../../images/README.md)
