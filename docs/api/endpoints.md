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

**レスポンス**: 削除成功メッセージ（200 OK）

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

### POST /rooms/:id/start-game
ゲームを開始します（ホストのみ）。

**レスポンス**: 開始されたゲーム情報（200 OK）

### DELETE /rooms/:id
ルームを削除します（ホストのみ）。

**レスポンス**: 削除成功メッセージ（200 OK）

---

## ゲーム管理

### GET /games
ゲーム一覧を取得します。

**クエリパラメータ**:
- `limit` (optional): 取得件数（デフォルト: 50）
- `offset` (optional): オフセット（デフォルト: 0）

**レスポンス**:
```json
[
  {
    "id": "game-uuid",
    "roomId": "room-uuid",
    "selectedCardId": 1,
    "politicianPlayerId": "player-uuid",
    "detectivePlayerIds": ["player1-uuid", "player2-uuid"],
    "questionsCount": 3,
    "result": "detective_win",
    "guessedCardId": 1,
    "startedAt": "2024-01-01T00:00:00Z",
    "finishedAt": "2024-01-01T00:10:00Z"
  }
]
```

### GET /games/:id
ゲーム詳細を取得します。

**レスポンス**: ゲーム情報（200 OK）

### POST /games
ゲームを作成します。

**リクエストボディ**:
```json
{
  "roomId": "room-uuid",
  "selectedCardId": 1,
  "politicianPlayerId": "player-uuid",
  "detectivePlayerIds": ["player1-uuid", "player2-uuid"]
}
```

**レスポンス**: 作成されたゲーム情報（201 Created）

### PUT /games/:id
ゲームを更新します（結果記録）。

**リクエストボディ**:
```json
{
  "questionsCount": 3,
  "result": "detective_win", // "detective_win" | "politician_win"
  "guessedCardId": 1,
  "finishedAt": "2024-01-01T00:10:00Z"
}
```

**レスポンス**: 更新されたゲーム情報（200 OK）

### GET /games/:id/questions
ゲームの質問・回答一覧を取得します。

**レスポンス**:
```json
[
  {
    "id": "question-uuid",
    "gameId": "game-uuid",
    "questionNumber": 1,
    "questionText": "これは環境政策ですか？",
    "askerPlayerId": "player-uuid",
    "answer": "yes", // "yes" | "probably_yes" | "probably_no" | "no"
    "answeredAt": "2024-01-01T00:01:00Z",
    "createdAt": "2024-01-01T00:00:50Z"
  }
]
```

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
    "politicianWins": 40,
    "avgQuestions": 2.5
  },
  "rooms": {
    "total": 30,
    "active": 5
  }
}
```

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

### GET /admin/games
ゲーム一覧を取得します（認証必要、詳細情報含む）。

**レスポンス**: ゲーム一覧（200 OK）

### GET /admin/games/:id
ゲーム詳細を取得します（認証必要、質問・回答情報含む）。

**レスポンス**: ゲーム詳細情報（200 OK）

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
- 関連する質問を削除（ゲーム経由）
- 関連するゲームを削除
- プレイヤーセッションを削除
- ルームカードを削除
- ルーム本体を削除

**レスポンス**:
```json
{
  "success": true,
  "roomId": "room-uuid"
}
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
- `games/` - ゲーム管理
- `admin/` - 管理画面API
- `auth/` - 認証API
- `websocket/` - WebSocket接続

詳細は [実装パターン集](../guides/implementation-patterns.md) を参照してください。

## 関連ドキュメント

- [WebSocketプロトコル](./websocket-protocol.md)
- [認証](./authentication.md)
- [データベーススキーマ](../database/schema.md)
