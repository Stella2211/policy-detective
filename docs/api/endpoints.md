# APIエンドポイント

このドキュメントでは、バックエンドAPIの全エンドポイントを説明します。

## 基本情報

- **ベースURL（開発環境）**: `http://localhost:8787`
- **ベースURL（本番環境）**: `https://api.policy-detective.starry-night.dev`
- **Content-Type**: `application/json`

## 汎用API

### GET /
APIバージョン情報を取得します。

**レスポンス例**:
```json
{
  "message": "Policy Detective API",
  "version": "1.0.0"
}
```

### GET /health
ヘルスチェックを実行します。

**レスポンス例**:
```json
{
  "status": "ok"
}
```

---

## カード管理

### GET /cards
カード一覧を取得します。

**レスポンス**:
```json
[
  {
    "id": 1,
    "title": "ベーシックインカム",
    "description": "すべての国民に無条件で一定額の現金を支給する政策",
    "imageUrl": "http://localhost:3002/cards/abc123.jpg",
    "imageKey": "cards/abc123.jpg",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]
```

### POST /admin/cards
新規カードを作成します（認証必要）。

**リクエストボディ**:
```json
{
  "title": "タイトル",
  "description": "サンプル政策",
  "imageKey": "cards/abc123.jpg" // オプション
}
```

**バリデーション**:
- `title`: 1-200文字、必須
- `description`: 1-1000文字、必須
- `imageKey`: 文字列、オプション

**レスポンス**: 作成されたカード情報（201 Created）

### PUT /admin/cards/:id
カードを更新します（認証必要）。

**リクエストボディ**:
```json
{
  "title": "更新後タイトル",
  "description": "更新後の説明",
  "imageKey": "cards/abc123.jpg",
  "isActive": true
}
```

**レスポンス**: 更新されたカード情報（200 OK）

### DELETE /admin/cards/:id
カードを削除します（認証必要）。

**処理内容**:
- 関連する`roomCards`を先に削除してからカードを削除
- FOREIGN KEY制約エラーを回避

**実装ファイル**: `backend/src/routes/cards/delete-card.ts:30-31`

**レスポンス**: 削除成功メッセージ（200 OK）

### POST /admin/cards/bulk-delete
複数のカードを一括削除します（認証必要）。

**リクエストボディ**:
```json
{
  "ids": [1, 2, 3, 4, 5]
}
```

**バリデーション**:
- `ids`: 数値の配列、1件以上100件以下、必須
- 各IDは正の整数

**処理内容**:
- 指定されたIDのカードが存在するか確認
- 関連する`roomCards`を先に削除してからカードを一括削除
- FOREIGN KEY制約エラーを回避

**実装ファイル**: `backend/src/routes/cards/bulk-delete-cards.ts`

**レスポンス**（200 OK）:
```json
{
  "message": "Cards deleted successfully",
  "deletedCount": 5
}
```

**エラーレスポンス**（404 Not Found）:
```json
{
  "message": "一部のカードが見つかりませんでした",
  "notFoundIds": [999]
}
```

### POST /admin/cards/bulk-upsert
複数のカードを一括追加/更新します（認証必要）。同名（title）のカードが存在する場合は更新、存在しない場合は新規作成します。

**リクエストボディ**:
```json
{
  "cards": [
    {
      "title": "ベーシックインカム",
      "description": "すべての国民に無条件で一定額の現金を支給する政策",
      "imageKey": "cards/abc123.jpg"
    },
    {
      "title": "新しい政策",
      "description": "新しい政策の説明",
      "imageKey": null
    }
  ]
}
```

**バリデーション**:
- `cards`: 配列、1件以上100件以下、必須
- 各カード:
  - `title`: 1-200文字、必須
  - `description`: 1-1000文字、必須
  - `imageKey`: 文字列、オプション

**処理内容**:
- 各カードについて、同名（title）のカードが存在するか確認
- 存在する場合は`description`と`imageKey`を更新
- 存在しない場合は新規作成

**実装ファイル**: `backend/src/routes/cards/bulk-upsert-cards.ts`

**レスポンス**（200 OK）:
```json
{
  "created": [
    {
      "id": 2,
      "title": "新しい政策",
      "description": "新しい政策の説明",
      "imageUrl": null,
      "imageKey": null,
      "isActive": true,
      "createdAt": "2025-11-09T00:00:00Z",
      "updatedAt": "2025-11-09T00:00:00Z"
    }
  ],
  "updated": [
    {
      "id": 1,
      "title": "ベーシックインカム",
      "description": "すべての国民に無条件で一定額の現金を支給する政策",
      "imageUrl": "http://localhost:18787/cards/abc123.jpg",
      "imageKey": "cards/abc123.jpg",
      "isActive": true,
      "createdAt": "2025-11-08T00:00:00Z",
      "updatedAt": "2025-11-09T00:00:00Z"
    }
  ],
  "summary": {
    "total": 2,
    "createdCount": 1,
    "updatedCount": 1
  }
}
```

---

## ルーム管理

### GET /rooms
ルーム一覧を取得します。

**クエリパラメータ**:
- `status` (optional): ルームのステータスでフィルタリング（`matching`, `card_selecting`, `playing`, `finished`）

**レスポンス**:
```json
[
  {
    "id": "room-uuid",
    "name": "部屋1",
    "hostPlayerId": "player-uuid",
    "isPublic": true,
    "maxPlayers": 3,
    "status": "matching",
    "isAiGame": false,
    "createdAt": "2024-01-01T00:00:00Z"
  }
]
```

### GET /rooms/:id
ルーム詳細を取得します。

**レスポンス**:
```json
{
  "id": "room-uuid",
  "name": "部屋1",
  "hostPlayerId": "player-uuid",
  "isPublic": true,
  "maxPlayers": 3,
  "status": "matching",
  "isAiGame": false,
  "createdAt": "2024-01-01T00:00:00Z",
  "cards": [
    // 11枚のカード情報
  ]
}
```

**重要**: レスポンスには部屋情報に加えて、その部屋で使用される11枚のカード情報（`cards`フィールド）が含まれます。

### POST /rooms
ルームを作成します。

**リクエストボディ**:
```json
{
  "hostPlayerId": "player-uuid",
  "displayName": "プレイヤー名",
  "withPassword": false, // パスワード保護するか
  "isAiGame": false, // AI対戦モードか
  "hostRole": "politician" // ホストの役職（"politician" | "detective"）
}
```

**処理内容**:
- 部屋作成時に、アクティブなカードから自動的に11枚をランダムに選択（Fisher-Yatesシャッフル）
- 選択されたカードは`room_cards`テーブルに保存され、そのゲームで使用される
- アクティブなカードが11枚未満の場合はエラーを返す
- `isAiGame: true`の場合、AI対戦モード用の部屋を作成

**レスポンス**: 作成されたルーム情報とパスワード（201 Created）

### POST /rooms/random-match
ランダムマッチング（探偵として参加）。

**リクエストボディ**:
```json
{
  "userId": "user-uuid",
  "displayName": "プレイヤー名"
}
```

**処理内容**:
- マッチング可能な部屋（`matching`状態、公開、AI対戦でない）を検索
- 見つかった場合はその部屋に参加
- 見つからない場合は404エラー

**レスポンス**: 参加したルーム情報（200 OK）

### POST /rooms/join-by-password
パスワードで部屋に参加（探偵として参加）。

**リクエストボディ**:
```json
{
  "userId": "user-uuid",
  "displayName": "プレイヤー名",
  "password": "12345678" // 8桁英数字
}
```

**レスポンス**: 参加したルーム情報（200 OK）

### GET /rooms/:roomId/chat
ルームのチャット履歴を取得します。

**パラメータ**:
- `roomId`: ルームID（UUID）

**レスポンス**:
```json
{
  "messages": [
    {
      "id": 1,
      "playerId": "player-uuid",
      "displayName": "プレイヤー1",
      "role": "detective",
      "message": "こんにちは！",
      "createdAt": "2025-11-05T08:00:00Z"
    }
  ]
}
```

**実装ファイル**: `backend/src/routes/rooms/get-chat-history.ts`

### POST /rooms/:id/start-game
ゲームを開始します（ホストのみ）。

**レスポンス**: 開始されたゲーム情報（200 OK）

### POST /rooms/:roomId/suggest-question
AIによる質問候補を生成します（探偵用、questioning状態のみ）。

**実装ファイル**: `backend/src/routes/rooms/suggest-question.ts`

**処理内容**:
1. ルーム情報を取得してquestioning状態であることを確認
2. ルームで使用中のカード一覧を取得
3. Durable Objectから質問履歴を取得
4. Gemini APIで質問候補を生成（`generateAiDetectiveQuestion`使用）

**レスポンス**:
```json
{
  "suggestedQuestion": "この政策は経済に関連していますか？"
}
```

**エラー**:
- 404: ルームが見つからない
- 400: questioning状態ではない
- 500: Gemini APIエラー

### DELETE /rooms/:id
ルームを削除します（ホストのみ）。

**レスポンス**: 削除成功メッセージ（200 OK）

---

## 管理画面API

### GET /admin/stats
統計情報を取得します（認証必要）。

**レスポンス**:
```json
{
  "cards": {
    "total": 50,
    "active": 45
  },
  "games": {
    "total": 100,
    "detectiveWins": 60,
    "politicianWins": 40
  },
  "rooms": {
    "total": 120,
    "active": 5,
    "finished": 100
  }
}
```

**注意**: `games.total`は`rooms.finished`（ゲーム終了済みの部屋数）と同じ値です。ゲーム状態はDurable Objectで管理され、結果のみDBに保存されます。

### GET /admin/logs
管理ログ一覧を取得します（認証必要）。

**クエリパラメータ**:
- `limit` (optional): 取得件数（デフォルト: 100）

**レスポンス**:
```json
[
  {
    "id": 1,
    "action": "create_card",
    "details": {
      "cardId": 1,
      "title": "新しいカード"
    },
    "ipAddress": "127.0.0.1",
    "userAgent": "Mozilla/5.0...",
    "createdAt": "2024-01-01T00:00:00Z"
  }
]
```

### POST /admin/logs
管理ログを記録します（認証必要）。

**リクエストボディ**:
```json
{
  "action": "create_card",
  "details": {
    "cardId": 1,
    "title": "新しいカード"
  }
}
```

**レスポンス**: 作成されたログ情報（201 Created）

### GET /admin/rooms
ルーム一覧を取得します（認証必要）。

**レスポンス**:
```json
[
  {
    "id": "room-uuid",
    "name": "部屋1",
    "hostPlayerId": "player-uuid",
    "isPublic": true,
    "password": null,
    "maxPlayers": 3,
    "status": "matching",
    "isAiGame": false,
    "createdAt": "2024-01-01T00:00:00Z",
    "closedAt": null
  }
]
```

### GET /admin/rooms/:roomId
ルーム詳細を取得します（認証必要）。

**レスポンス**:
```json
{
  "id": "room-uuid",
  "name": "部屋1",
  "hostPlayerId": "player-uuid",
  "isPublic": true,
  "password": null,
  "maxPlayers": 3,
  "status": "finished",
  "isAiGame": false,
  "result": "detective_win",
  "createdAt": "2024-01-01T00:00:00Z",
  "closedAt": "2024-01-01T00:10:00Z",
  "players": [
    {
      "id": "session-uuid",
      "userId": "user-uuid",
      "displayName": "プレイヤー1",
      "role": "politician",
      "isHost": true,
      "isConnected": false
    }
  ],
  "cards": [
    // 11枚のカード情報
  ],
  "gameState": {
    "selectedCardId": 1,
    "questions": [
      {
        "questionNumber": 1,
        "questionText": "これは環境政策ですか？",
        "answer": "yes",
        "askerPlayerId": "player-uuid",
        "askerDisplayName": "プレイヤー2",
        "answeredAt": 1234567890
      }
    ],
    "questionsCount": 3,
    "result": "detective_win",
    "guessedCardId": 1,
    "status": "finished"
  }
}
```

**注意**: `gameState`はDurable Objectから取得したリアルタイムゲーム状態です。ルームが存在しない場合は`null`になります。

### POST /admin/rooms/stop-matching
マッチングを中止します（認証必要）。

**リクエストボディ**:
```json
{
  "roomId": "room-uuid"
}
```

**処理内容**:
- ルームの状態を`matching_failed`に変更
- `closedAt`を現在時刻に設定
- Durable ObjectにWebSocket経由で解散通知を送信
- 接続中のすべてのプレイヤーに`room_disbanded`メッセージを送信

**レスポンス**:
```json
{
  "success": true,
  "roomId": "room-uuid"
}
```

### DELETE /admin/rooms/:roomId
ルームを削除します（認証必要）。

**処理内容**:
- ルームを削除
- CASCADE DELETE により、関連する`playerSessions`と`roomCards`が自動的に削除されます

**レスポンス**:
```json
{
  "success": true,
  "roomId": "room-uuid"
}
```

---

## 画像サービスAPI

画像サービスは別のWorkerとして動作し、Cloudflare R2バケットと連携して画像をホスティングします。

**ベースURL（開発環境）**: `http://localhost:18787`
**ベースURL（本番環境）**: `https://images.policy-detective.starry-night.dev`

### POST /upload
画像をR2バケットにアップロードします（**認証必要**）。

**認証**: `Authorization: Bearer <JWT_TOKEN>`ヘッダーが必須

**リクエスト**:
- Content-Type: `multipart/form-data`
- Body: `file` フィールドに画像ファイル

**バリデーション**:
- ファイルサイズ: 最大5MB
- ファイル形式: `image/jpeg`, `image/png`, `image/webp`, `image/gif`

**レスポンス**（201 Created）:
```json
{
  "key": "cards/abc123xyz.jpg"
}
```

**エラーレスポンス**:
```json
{
  "message": "ファイルサイズが大きすぎます（最大5MB）"
}
```

**実装ファイル**: `images/src/routes/upload.ts`

### GET /:key
画像をR2バケットから取得します（**認証不要**）。

**パラメータ**:
- `key`: 画像のキー（例: `cards/abc123xyz.jpg`）

**レスポンス**:
- 画像ファイル（Content-Type: `image/jpeg` など）
- Cache-Control: `public, max-age=31536000, immutable`（1年間キャッシュ、不変）
- ETag: R2が生成したETag

**404レスポンス**:
画像が見つからない場合は404エラーが返されます。

**実装ファイル**: `images/src/routes/get-image.ts`

### 画像アップロードの使用例

**管理画面からアップロード**:
```typescript
// admin/src/lib/client.ts
import { uploadImage } from "../lib/client"

const data = await uploadImage(file)
console.log(data.key) // "cards/abc123xyz.jpg"
```

**画像URLの生成**:
```typescript
// backend/src/lib/images.ts
import { getImagesBaseUrl } from "../config/constants"

const imageUrl = `${getImagesBaseUrl(env)}/${imageKey}`
// => "https://images.policy-detective.starry-night.dev/cards/abc123xyz.jpg"
```

---

## 認証API

認証の詳細は [認証](./authentication.md) を参照してください。

### POST /auth/request-code
認証コードを生成し、Discord Webhookで送信します（未保護）。

### POST /auth/verify-code
認証コードを検証し、JWTトークンを発行します（未保護）。

### POST /auth/verify-token
JWTトークンを検証します（未保護）。

### POST /admin/auth/cleanup-codes
期限切れの認証コードを削除します（認証必要）。

---

## 設定API

アプリケーションのグローバル設定を管理します。

### GET /settings/:key
設定値を取得します（認証不要）。

**パラメータ**:
- `key`: 設定キー（例: `card_frame_image_key`）

**レスポンス**:
```json
{
  "key": "card_frame_image_key",
  "value": "frames/frame001.png"
}
```

**設定が存在しない場合**:
```json
{
  "key": "card_frame_image_key",
  "value": null
}
```

**実装ファイル**: `backend/src/routes/settings/get-setting.ts`

### PUT /admin/settings/:key
設定値を更新します（認証必要）。

**パラメータ**:
- `key`: 設定キー（例: `card_frame_image_key`）

**リクエストボディ**:
```json
{
  "value": "frames/frame001.png"
}
```

**設定を削除する場合**:
```json
{
  "value": null
}
```

**レスポンス**:
```json
{
  "key": "card_frame_image_key",
  "value": "frames/frame001.png"
}
```

**実装ファイル**: `backend/src/routes/settings/update-setting.ts`

**使用例**:
- **カード枠画像**: 管理画面からカード枠画像をアップロードすると、`card_frame_image_key`に画像キーが保存されます
  - フロントエンドは`GET /settings/card_frame_image_key`で設定を取得し、カードの背景画像として表示します
- **アンケートURL**: 管理画面のダッシュボードでアンケートURLを設定すると、`survey_url`にURLが保存されます
  - フロントエンドは`GET /settings/survey_url`で設定を取得し、ゲーム終了時の勝利ダイアログとサイドメニューにアンケートリンクを表示します

---

## エラーレスポンス

### 400 Bad Request
リクエストが不正な場合。

```json
{
  "error": "バリデーションエラーメッセージ"
}
```

### 401 Unauthorized
認証が必要なエンドポイントに未認証でアクセスした場合。

```json
{
  "error": "認証が必要です"
}
```

### 404 Not Found
リソースが見つからない場合。

```json
{
  "error": "カードが見つかりません"
}
```

### 500 Internal Server Error
サーバー内部エラー。

```json
{
  "error": "内部エラーが発生しました"
}
```

---

## 実装ファイル

すべてのエンドポイントは1ファイル1関数の原則に従って実装されています。

**ディレクトリ**: `backend/src/routes/`

- `general/` - 汎用API
- `cards/` - カード管理
- `rooms/` - ルーム管理
- `admin/` - 管理画面API
- `auth/` - 認証API
- `settings/` - 設定API
- `websocket/` - WebSocket接続

詳細は [実装パターン集](../guides/implementation-patterns.md) を参照してください。

## 関連ドキュメント

- [WebSocketプロトコル](./websocket-protocol.md)
- [認証](./authentication.md)
- [データベーススキーマ](../database/schema.md)
