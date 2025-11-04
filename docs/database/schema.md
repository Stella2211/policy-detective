# データベーススキーマ

このドキュメントでは、政策探偵ゲームのデータベーススキーマを説明します。

## 概要

- **データベース**: Cloudflare D1（SQLiteベースのサーバーレスデータベース）
- **ORM**: Drizzle ORM
- **スキーマ定義**: `backend/src/db/schema.ts`
- **マイグレーション**: `backend/drizzle/migrations/`

---

## テーブル一覧

### cards（カード情報）

ゲームで使用する政策カードを管理します。

#### カラム

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| id | INTEGER | PRIMARY KEY, AUTO INCREMENT | カードID |
| title | TEXT | NOT NULL | カードタイトル |
| description | TEXT | NOT NULL | カードの説明 |
| imageUrl | TEXT | NULLABLE | 画像URL（非推奨、移行期間中のみ保持） |
| imageKey | TEXT | NULLABLE | 画像ファイルキー（R2のパス、例: `cards/abc123.jpg`） |
| isActive | BOOLEAN | NOT NULL, DEFAULT true | アクティブフラグ |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 作成日時 |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 更新日時 |

#### 画像管理

- **新方式**: `imageKey`にR2のファイルキーを保存し、APIレスポンス時に`imageUrl`を動的生成
- **旧方式**: `imageUrl`に完全なURLを保存（非推奨）

#### 注意事項

- アクティブなカード（`isActive: true`）が11枚未満の場合、ルーム作成時にエラーが発生します
- 管理画面から追加・編集・削除が可能です

---

### rooms（ゲームルーム）

プレイヤーが集まるゲームルームを管理します。

#### カラム

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| id | TEXT | PRIMARY KEY | ルームID（UUID） |
| name | TEXT | NOT NULL | ルーム名 |
| hostPlayerId | TEXT | NOT NULL | ホストプレイヤーID |
| isPublic | BOOLEAN | NOT NULL, DEFAULT true | 公開フラグ |
| password | TEXT | NULLABLE | パスワード（8桁英数字、非公開の場合） |
| maxPlayers | INTEGER | NOT NULL, DEFAULT 3 | 最大プレイヤー数 |
| status | TEXT | NOT NULL, DEFAULT 'matching' | ゲームステータス |
| isAiGame | BOOLEAN | NOT NULL, DEFAULT false | AI対戦モードフラグ |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 作成日時 |
| closedAt | TIMESTAMP | NULLABLE | 閉鎖日時 |

#### ステータス

- `matching`: プレイヤー募集中
- `card_selecting`: 政治家がカード選択中
- `questioning`: 質問・回答フェーズ
- `finished`: ゲーム終了
- `matching_failed`: マッチング失敗（全プレイヤーまたは政治家が退出）

#### AI対戦モード

- `isAiGame: true`の場合、AI対戦モード用の部屋として識別されます
- AI対戦モードでは、AIプレイヤーが自動的に追加されます

---

### roomCards（部屋カード中間テーブル）

各部屋で使用する11枚のカードを管理します。

#### カラム

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| id | INTEGER | PRIMARY KEY, AUTO INCREMENT | ID |
| roomId | TEXT | NOT NULL, FOREIGN KEY → rooms(id) | ルームID |
| cardId | INTEGER | NOT NULL, FOREIGN KEY → cards(id) | カードID |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 作成日時 |

#### 処理内容

- 部屋作成時にアクティブなカードから自動的に11枚をランダム選択（Fisher-Yatesシャッフル）
- 選択されたカードは`room_cards`テーブルに保存され、そのゲームで使用されます

---

### games（ゲーム記録）

各ゲームの詳細情報と結果を記録します。

#### カラム

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| id | TEXT | PRIMARY KEY | ゲームID（UUID） |
| roomId | TEXT | NOT NULL, FOREIGN KEY → rooms(id) | ルームID |
| selectedCardId | INTEGER | NOT NULL, FOREIGN KEY → cards(id) | 正解カードID |
| politicianPlayerId | TEXT | NOT NULL | 政治家プレイヤーID |
| detectivePlayerIds | TEXT | NOT NULL | 探偵プレイヤーIDのJSON配列 |
| questionsCount | INTEGER | NULLABLE | 質問数 |
| result | TEXT | NULLABLE | ゲーム結果 |
| guessedCardId | INTEGER | NULLABLE, FOREIGN KEY → cards(id) | 推理されたカードID |
| startedAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 開始日時 |
| finishedAt | TIMESTAMP | NULLABLE | 終了日時 |

#### ゲーム結果

- `detective_win`: 探偵の勝利
- `politician_win`: 政治家の勝利

---

### questions（質問・回答履歴）

ゲーム中の質問と政治家の回答を記録します。

#### カラム

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| id | TEXT | PRIMARY KEY | 質問ID（UUID） |
| gameId | TEXT | NOT NULL, FOREIGN KEY → games(id) | ゲームID |
| questionNumber | INTEGER | NOT NULL | 質問番号（1-3） |
| questionText | TEXT | NOT NULL | 質問内容 |
| askerPlayerId | TEXT | NOT NULL | 質問者プレイヤーID |
| answer | TEXT | NULLABLE | 回答 |
| answeredAt | TIMESTAMP | NULLABLE | 回答日時 |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 作成日時 |

#### 回答の種類

- `yes`: 完全に当てはまる
- `probably_yes`: おそらく当てはまる
- `probably_no`: おそらく当てはまらない
- `no`: 完全に当てはまらない

---

### playerSessions（プレイヤーセッション）

WebSocket接続中のプレイヤー情報を管理します。

#### カラム

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| id | TEXT | PRIMARY KEY | セッションID（UUID） |
| roomId | TEXT | NOT NULL, FOREIGN KEY → rooms(id) | ルームID |
| userId | TEXT | NOT NULL | ユーザーID（localStorage） |
| displayName | TEXT | NOT NULL | 表示名 |
| role | TEXT | NOT NULL | 役割 |
| isHost | BOOLEAN | NOT NULL, DEFAULT false | ホストフラグ |
| isConnected | BOOLEAN | NOT NULL, DEFAULT true | 接続状態 |
| connectedAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 接続日時 |
| disconnectedAt | TIMESTAMP | NULLABLE | 切断日時 |

#### 役割

- `politician`: 政治家（1人）
- `detective`: 探偵（最大3人）
- `spectator`: 観戦者（無制限）

---

### adminLogs（管理ログ）

管理画面のアクセスログを記録します。

#### カラム

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| id | INTEGER | PRIMARY KEY, AUTO INCREMENT | ログID |
| action | TEXT | NOT NULL | アクション（例: `create_card`, `delete_card`） |
| details | TEXT | NULLABLE | 詳細情報（JSON） |
| ipAddress | TEXT | NULLABLE | IPアドレス |
| userAgent | TEXT | NULLABLE | User-Agent |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 作成日時 |

---

### authCodes（認証コード）

Discord Webhook経由の管理画面認証コードを管理します。

#### カラム

| カラム名 | 型 | 制約 | 説明 |
|---------|-----|------|------|
| id | INTEGER | PRIMARY KEY, AUTO INCREMENT | ID |
| code | TEXT | NOT NULL | 認証コード（8桁英数字、大文字） |
| isUsed | BOOLEAN | NOT NULL, DEFAULT false | 使用済みフラグ |
| expiresAt | TIMESTAMP | NOT NULL | 有効期限（15分） |
| usedAt | TIMESTAMP | NULLABLE | 使用日時 |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT (unixepoch()) | 作成日時 |

---

## ER図

```
cards
  ↓ (1:N)
roomCards
  ↓ (N:1)
rooms
  ↓ (1:N)
games
  ↓ (1:N)
questions

rooms
  ↓ (1:N)
playerSessions
```

---

## タイムスタンプ管理

すべてのタイムスタンプは以下の形式で管理されます：

- **型**: `integer`
- **モード**: `"timestamp"`
- **デフォルト値**: `sql\`(unixepoch())\``（Unix時間）

**例**:
```typescript
createdAt: integer("created_at", { mode: "timestamp" })
  .notNull()
  .default(sql`(unixepoch())`)
```

---

## Drizzle ORMの使用

### インスタンス作成

```typescript
import { drizzle } from "drizzle-orm/d1"
import * as schema from "./db/schema"

const db = drizzle(c.env.policy_detective_db, { schema })
```

### クエリ例

```typescript
// SELECT
const cards = await db.select().from(schema.cards)

// INSERT with returning
const result = await db
  .insert(schema.cards)
  .values({ title: "新しいカード", description: "説明" })
  .returning()

// UPDATE
await db
  .update(schema.cards)
  .set({ title: "更新後のタイトル" })
  .where(eq(schema.cards.id, 1))

// DELETE
await db
  .delete(schema.cards)
  .where(eq(schema.cards.id, 1))
```

---

## 関連ドキュメント

- [マイグレーション手順](./migrations.md)
- [APIエンドポイント](../api/endpoints.md)
- [実装パターン集](../guides/implementation-patterns.md#1-データベーススキーマ定義)
