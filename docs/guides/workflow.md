# 開発ワークフロー

## 新機能追加時の手順

### 1. データベーススキーマの定義（必要に応じて）

**ファイル**: `backend/src/db/schema.ts`

スキーマ変更後のコマンド:
```bash
cd backend
bun run db:generate      # マイグレーション生成
bun run db:migrate:local # ローカルに適用
```

### 2. バックエンドAPIの実装

**ディレクトリ構造**:
```
backend/src/
├── lib/                 # 共通ライブラリ
│   ├── factory.ts       # 共通ファクトリー
│   ├── database.ts      # DB接続ヘルパー
│   └── images.ts        # 画像URL生成
├── routes/
│   └── [feature]/
│       ├── get-[feature].ts    # 1ファイル1エンドポイント
│       ├── create-[feature].ts
│       └── index.ts            # エクスポート統合
└── schemas/
    └── [feature].ts     # Zodバリデーションスキーマ
```

**重要なポイント**:
- 1ファイル1エンドポイント原則（平均30行、最大113行）
- 共通ライブラリの活用（`lib/`ディレクトリ）
- 完全な型安全性（`as`や`any`を使用しない）

詳細は [実装パターン集](./implementation-patterns.md) を参照。

### 3. フロントエンドでの型安全な呼び出し

**ファイル**: `frontend/src/lib/client.ts` または `admin/src/lib/client.ts`

Hono RPC Clientを使用して型安全なAPI呼び出しを実現。

### 4. テストの作成（推奨）

**テストファイルの配置**:
- 実装ファイルと同じディレクトリに配置
- 命名規則: `*.test.ts` または `*.test.tsx`
- 例: `src/routes/cards.ts` → `src/routes/cards.test.ts`

**テスト実行**:
```bash
# バックエンド
cd backend && bun run test        # 一度実行
cd backend && bun run test:watch  # watchモード

# フロントエンド
cd frontend && bun run test
cd frontend && bun run test:watch

# 管理画面
cd admin && bun run test
cd admin && bun run test:watch
```

詳細は [テスト哲学](../testing/philosophy.md) を参照。

### 5. ルートの追加（TanStack Router）

**フロントエンド/管理画面**:
- `src/routes/`に新しいファイルを作成
- ファイル名がURLパスに対応（`about.tsx` → `/about`）
- サーバが起動されている場合、自動的にテンプレートが生成されます

### 6. UIコンポーネントの追加

**shadcn/uiコンポーネント**:
- `frontend/src/components/ui/` または `admin/src/components/ui/` に配置済み
- 必要に応じて追加: `npx shadcn@latest add [component-name]`
- **注意**: `ui/`フォルダ内のコンポーネントは直接編集しない（今後の更新を容易にするため）

## 開発のヒント

### 型安全性を保つ
- バックエンドの型定義（`AppType`）を必ずエクスポート
- フロントエンドでは`hono/client`の`hc`関数で型を適用
- TanStack Routerのファイルベースルーティングを活用
- Drizzle ORMでデータベース操作も型安全に

### データベース操作
- Drizzleインスタンスは各リクエストで作成する（軽量）
- タイムスタンプは`integer`型 + `mode: "timestamp"`で管理
- `returning()`でINSERT/UPDATE後のデータを取得
- Drizzle Studioでローカルデータベースを確認可能: `cd backend && bun run db:studio`

### パフォーマンス最適化
- TanStack Queryでサーバーステートをキャッシュ
- React.lazy()でコード分割
- Cloudflare WorkersでエッジにAPIをデプロイ
- D1はSQLiteベースで高速

### エラーハンドリング
- バックエンドで`HttpException`を使用してHTTPエラーコードを適切に返す
- フロントエンドではTanStack QueryのエラーハンドリングとRCCを活用
- zodでバリデーション（フロント・バック両方）

## 依存関係の管理

### 新しいパッケージの追加
```bash
# フロントエンドに追加
cd frontend && bun add package-name

# バックエンドに追加
cd backend && bun add package-name

# 管理画面に追加
cd admin && bun add package-name

# 画像サービスに追加
cd images && bun add package-name

# ルートに追加（開発ツール等）
bun add -D package-name
```

### 更新
```bash
bun update  # すべての依存関係を更新
```

### 自動更新（Dependabot）

このプロジェクトでは、Dependabotが週次で依存関係の更新をチェックし、自動的にプルリクエストを作成します。

**対象**:
- Root workspace (`/`)
- Frontend workspace (`/frontend`)
- Backend workspace (`/backend`)
- Admin workspace (`/admin`)
- Images service workspace (`/images`)
- GitHub Actions (`.github/workflows/`)

**設定ファイル**: `.github/dependabot.yml`

**動作**:
- 毎週、各ワークスペースの依存関係をチェック
- 更新が必要な場合、適切なラベル付きでプルリクエストを作成
- 最大10個（GitHub Actionsは5個）のプルリクエストを同時に開く

**プルリクエストの確認**:
1. GitHubのPull requestsタブでDependabotのPRを確認
2. 変更内容を確認し、必要に応じてテストを実行
3. 問題がなければマージ

## 型チェック

### 全サービスの型チェック
```bash
# ルートディレクトリで
bun run check
```

### 個別サービスの型チェック
```bash
bun run check:frontend
bun run check:backend
bun run check:admin
bun run check:images
bun run check:root
```

## デバッグ

### ローカルデータベースの確認
```bash
cd backend
bun run db:studio  # Drizzle Studioを起動
```

### ログの確認
- **フロントエンド**: ブラウザの開発者ツール（Console）
- **バックエンド**: ターミナル（`wrangler dev`のログ）
- **WebSocket**: ブラウザの開発者ツール（Network > WS）

### Cloudflareバインディング型定義の再生成
```bash
cd backend
bun run cf-typegen
```

または

```bash
cd images
bun run cf-typegen
```

## デプロイ

本番環境へのデプロイに関する詳細情報は、[デプロイメントガイド](./deployment.md)を参照してください。

### クイックリファレンス

**手動デプロイ**:
```bash
# バックエンド
cd backend && bun run deploy

# フロントエンド
cd frontend && bun run deploy

# 管理画面
cd admin && bun run deploy

# 画像サービス
cd images && bun run deploy
```

**自動デプロイ（GitHub Actions）**:
- `main`ブランチへのプッシュ時に自動実行
- 各サービスのディレクトリに変更があった場合のみデプロイ

詳細は[デプロイメントガイド](./deployment.md)を参照してください。
