# マイグレーション手順

このドキュメントでは、データベーススキーマの変更とマイグレーションの手順を説明します。

## 概要

- **ORM**: Drizzle ORM
- **マイグレーションツール**: Drizzle Kit
- **スキーマ定義**: `backend/src/db/schema.ts`
- **マイグレーションファイル**: `backend/drizzle/migrations/`
- **設定ファイル**: `backend/drizzle.config.ts`

---

## マイグレーションワークフロー

### 1. スキーマを変更

**ファイル**: `backend/src/db/schema.ts`

**例**: 新しいテーブルを追加

```typescript
import { sql } from "drizzle-orm"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"

export const newTable = sqliteTable("new_table", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
})
```

---

### 2. マイグレーションを生成

スキーマ変更を検出し、マイグレーションファイルを自動生成します。

```bash
cd backend
bun run db:generate
```

**生成されるファイル**:
- `drizzle/migrations/XXXX_migration_name.sql` - SQLマイグレーション
- `drizzle/migrations/meta/` - メタデータ

**例**:
```
drizzle/migrations/
├── 0000_initial_schema.sql
├── 0001_add_image_key.sql
├── 0002_add_password.sql
└── meta/
    ├── _journal.json
    └── 0002_snapshot.json
```

---

### 3. マイグレーションを適用

#### ローカル環境（開発用）

```bash
cd backend
bun run db:migrate:local
```

**処理内容**:
- `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/policy_detective_db.sqlite`に適用
- ローカル開発サーバーが使用するデータベース

**注意**:
- 初回は`bun run dev`を一度実行してデータベースを初期化する必要があります

---

#### 本番環境

```bash
cd backend
bun run db:migrate:prod
```

**処理内容**:
- Cloudflare D1の本番データベースに適用
- 事前にWranglerでログインが必要: `bunx wrangler login`

**警告**:
- 本番環境のマイグレーションは慎重に実行してください
- ロールバックが困難な場合があります

---

## Drizzle Studio（データベース確認）

Drizzle Studioを使用して、ローカルデータベースの内容を視覚的に確認できます。

### 起動方法

```bash
cd backend
bun run db:studio
```

ブラウザで `https://local.drizzle.studio/` にアクセスします。

**注意**:
- 事前に`bun run dev`を一度実行してローカルDBを初期化する必要があります

### 機能

- テーブル一覧の表示
- データの閲覧
- データの編集（追加・更新・削除）
- SQLクエリの実行

---

## コマンド一覧

| コマンド | 説明 |
|---------|------|
| `bun run db:generate` | マイグレーションファイルを生成 |
| `bun run db:migrate:local` | ローカル環境にマイグレーションを適用 |
| `bun run db:migrate:prod` | 本番環境にマイグレーションを適用 |
| `bun run db:studio` | Drizzle Studioを起動 |
| `bun run cf-typegen` | Cloudflareバインディング型定義を再生成 |

---

## トラブルシューティング

### ローカルDBが見つからない

**エラー**:
```
Error: Cannot find local database
```

**解決方法**:
```bash
# ルートディレクトリで開発サーバーを起動（DBを初期化）
bun run dev
```

---

### マイグレーションエラー

**エラー**:
```
Error: Migration failed
```

**解決方法**:

1. マイグレーションファイルを確認:
   ```bash
   ls backend/drizzle/migrations/
   ```

2. マイグレーションを再生成:
   ```bash
   cd backend
   bun run db:generate
   ```

3. ローカルに適用:
   ```bash
   bun run db:migrate:local
   ```

4. 開発サーバーを再起動

---

### スキーマ変更が反映されない

**解決方法**:

1. `backend/src/db/schema.ts`を編集
2. マイグレーションを生成: `bun run db:generate`
3. ローカルに適用: `bun run db:migrate:local`
4. 開発サーバーを再起動

---

### Drizzle Studioが起動しない

**エラー**:
```
Error: Cannot connect to database
```

**解決方法**:
```bash
# 先に開発サーバーを起動してローカルDBを初期化
bun run dev

# 別のターミナルでDrizzle Studioを起動
cd backend
bun run db:studio
```

---

## マイグレーションのベストプラクティス

### 1. スキーマ変更前にバックアップ

本番環境のマイグレーション前に、データベースのバックアップを取得してください。

**ローカル環境**:
```bash
# SQLiteファイルをコピー
cp backend/.wrangler/state/v3/d1/miniflare-D1DatabaseObject/policy_detective_db.sqlite \
   backend/.wrangler/state/v3/d1/miniflare-D1DatabaseObject/policy_detective_db.sqlite.backup
```

---

### 2. マイグレーションファイルを確認

生成されたマイグレーションファイルを確認し、意図した変更が含まれているか確認してください。

**例**:
```sql
-- drizzle/migrations/0003_add_user_id.sql
ALTER TABLE player_sessions ADD COLUMN user_id TEXT NOT NULL DEFAULT '';
```

---

### 3. ローカルで先にテスト

本番環境に適用する前に、必ずローカル環境でマイグレーションをテストしてください。

```bash
# ローカルでテスト
cd backend
bun run db:migrate:local
bun run dev  # 正常に起動するか確認
```

---

### 4. 段階的なマイグレーション

大規模な変更は、複数のマイグレーションに分割して段階的に適用してください。

**良い例**:
1. カラムを追加（nullable）
2. データを移行
3. カラムをnot nullに変更

**悪い例**:
1. テーブルを削除して再作成（データロスのリスク）

---

### 5. ロールバック計画

マイグレーションが失敗した場合のロールバック計画を立ててください。

**例**:
```sql
-- ロールバック用SQL（手動実行）
ALTER TABLE player_sessions DROP COLUMN user_id;
```

---

## SQLiteファイルの直接確認

開発環境では、SQLiteファイルを直接確認できます。

```bash
cd backend
sqlite3 .wrangler/state/v3/d1/miniflare-D1DatabaseObject/policy_detective_db.sqlite

# SQLiteコマンド
.tables              # テーブル一覧
.schema cards        # cardsテーブルのスキーマ
SELECT * FROM cards; # データの確認
.quit                # 終了
```

---

## 関連ドキュメント

- [データベーススキーマ](./schema.md)
- [開発ワークフロー](../guides/workflow.md)
- [トラブルシューティング](../guides/troubleshooting.md#4-データベース関連のエラー)
- [実装パターン集](../guides/implementation-patterns.md#1-データベーススキーマ定義)
