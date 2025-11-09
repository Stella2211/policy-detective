# WebSocketプロトコル

このドキュメントでは、政策探偵ゲームのWebSocket通信プロトコルを説明します。

## 概要

WebSocket通信は、Cloudflare Durable Objectsを使用してリアルタイムゲーム進行を実現しています。

### 接続エンドポイント

- **開発環境**: `ws://localhost:8787/ws/:roomId`
- **本番環境**: `wss://api.policy-detective.starry-night.dev/ws/:roomId`

### 実装ファイル

- **Durable Objects本体**: `backend/src/durable-objects/GameRoom.ts`
- **共通ライブラリ**: `backend/src/lib/game-room/`
- **WebSocketエンドポイント**: `backend/src/routes/websocket/game-room.ts`
- **メッセージ型定義**: `backend/src/types/websocket.ts`、`frontend/src/types/websocket.ts`

---

## クライアント → サーバー

### join - プレイヤー参加

プレイヤーがルームに参加します。

```typescript
{
  "type": "join",
  "userId": "user-uuid", // ユーザーの永続的なID（localStorage）
  "displayName": "プレイヤー1"
}
```

**処理内容**:
- 既存セッションがある場合は役割を維持したまま再接続
- 新規参加の場合は役割を自動割り当て（政治家1人、探偵最大3人、観戦者無制限）
- 他のプレイヤーに参加通知をブロードキャスト

---

### card_selected - カード選択（政治家のみ）

政治家が正解のカードを選択します。

```typescript
{
  "type": "card_selected",
  "cardId": 1
}
```

**条件**:
- 政治家役のみ実行可能
- ゲーム状態が`card_selecting`の場合のみ有効

**処理内容**:
- 選択されたカードをゲーム状態に保存
- ゲーム状態を`questioning`に変更
- 他のプレイヤーに`game_started`通知をブロードキャスト

---

### question - 質問送信（探偵のみ）

探偵が政治家に質問を送信します。

```typescript
{
  "type": "question",
  "questionText": "これは環境政策ですか？"
}
```

**条件**:
- 探偵役のみ実行可能
- ゲーム状態が`questioning`の場合のみ有効
- 質問数が3回以内

**処理内容**:
- 質問をゲーム状態に追加
- 他のプレイヤーに質問通知をブロードキャスト
- AI政治家の場合、自動的に回答を生成

---

### answer - 回答送信（政治家のみ）

政治家が探偵の質問に回答します。

```typescript
{
  "type": "answer",
  "questionId": "question-uuid",
  "answer": "yes" // "yes" | "probably_yes" | "probably_no" | "no"
}
```

**条件**:
- 政治家役のみ実行可能
- 未回答の質問が存在する場合のみ有効

**処理内容**:
- 回答をゲーム状態に保存
- 他のプレイヤーに回答通知をブロードキャスト
- AI探偵の場合、次の質問を自動生成（質問数が3回未満の場合）

---

### guess - 推理実行（探偵のみ）

探偵が正解のカードを推理します。

```typescript
{
  "type": "guess",
  "cardId": 1
}
```

**条件**:
- 探偵役のみ実行可能
- ゲーム状態が`questioning`の場合のみ有効

**処理内容**:
- 推理されたカードと正解カードを比較
- ゲーム結果を判定（`detective_win` または `politician_win`）
- ゲーム状態を`finished`に変更
- データベースにゲーム結果を保存
- 他のプレイヤーに`game_finished`通知をブロードキャスト

---

### chat_message - チャットメッセージ送信

全プレイヤーがゲーム中にチャットメッセージを送信します。

```typescript
{
  "type": "chat_message",
  "message": "こんにちは！"
}
```

**条件**:
- ゲーム開始後（`questioning`または`finished`状態）に送信可能
- メッセージは1文字以上500文字以内

**処理内容**:
- メッセージをデータベースに保存
- 全プレイヤーにチャットメッセージ通知をブロードキャスト

---

## サーバー → クライアント

### role_assigned - 役割割り当て通知

プレイヤーに役割が割り当てられたことを通知します。

```typescript
{
  "type": "role_assigned",
  "role": "politician" // "politician" | "detective" | "spectator"
}
```

**送信タイミング**: プレイヤーが参加（または再接続）した直後

---

### player_joined - プレイヤー参加通知

新しいプレイヤーがルームに参加したことを通知します。

```typescript
{
  "type": "player_joined",
  "player": {
    "id": "player-uuid",
    "displayName": "プレイヤー1",
    "role": "detective",
    "isConnected": true
  }
}
```

**送信タイミング**: プレイヤーが新規参加または再接続した時

---

### player_left - プレイヤー退出通知

プレイヤーがルームから退出したことを通知します。

```typescript
{
  "type": "player_left",
  "playerId": "player-uuid"
}
```

**送信タイミング**: プレイヤーのWebSocket接続が切断された時

---

### players_update - プレイヤーリスト更新

現在のプレイヤーリストとゲーム状態を通知します。

```typescript
{
  "type": "players_update",
  "players": [
    {
      "id": "player-uuid",
      "displayName": "プレイヤー1",
      "role": "politician",
      "isConnected": true
    }
  ],
  "gameState": {
    "status": "matching",
    "selectedCard": null,
    "questions": [],
    "result": null
  }
}
```

**送信タイミング**:
- プレイヤーが参加・退出した時
- ゲーム状態が変更された時

---

### game_started - ゲーム開始通知

ゲームが開始されたことを通知します。

```typescript
{
  "type": "game_started",
  "gameState": {
    "status": "questioning",
    "selectedCard": { /* カード情報（政治家のみ） */ },
    "questions": [],
    "result": null
  }
}
```

**送信タイミング**: 政治家がカードを選択した時

**注意**:
- 探偵と観戦者には`selectedCard`は送信されない（`null`）
- 政治家のみ正解カードを確認可能

---

### question - 質問通知

探偵が質問を送信したことを通知します。

```typescript
{
  "type": "question",
  "question": {
    "id": "question-uuid",
    "questionNumber": 1,
    "questionText": "これは環境政策ですか？",
    "askerPlayerId": "player-uuid",
    "askerDisplayName": "プレイヤー1"
  }
}
```

**送信タイミング**: 探偵が質問を送信した時

---

### answer - 回答通知

政治家が質問に回答したことを通知します。

```typescript
{
  "type": "answer",
  "questionId": "question-uuid",
  "answer": "yes" // "yes" | "probably_yes" | "probably_no" | "no"
}
```

**送信タイミング**: 政治家が回答を送信した時

---

### chat_message - チャットメッセージ通知

プレイヤーがチャットメッセージを送信したことを全員に通知します。

```typescript
{
  "type": "chat_message",
  "id": 1,
  "playerId": "player-uuid",
  "displayName": "プレイヤー1",
  "role": "detective", // "politician" | "detective"
  "message": "こんにちは！",
  "createdAt": "2025-11-05T08:00:00Z"
}
```

**送信タイミング**: 任意のプレイヤーがチャットメッセージを送信した時

**受信対象**: 全プレイヤー（探偵・政治家）

---

### game_finished - ゲーム終了通知

ゲームが終了したことを通知します。

```typescript
{
  "type": "game_finished",
  "result": "detective_win", // "detective_win" | "politician_win"
  "selectedCardId": 1,
  "guessedCardId": 1
}
```

**送信タイミング**: 探偵が推理を実行した時

---

### disconnect_timer_started - 切断タイマー開始通知

プレイヤーが切断し、5分後にAI対戦モードに切り替わることを通知します。

```typescript
{
  "type": "disconnect_timer_started",
  "role": "politician", // 切断したプレイヤーの役割
  "waitTimeSeconds": 300 // 5分
}
```

**送信タイミング**: 政治家または全探偵が切断した時

---

### disconnect_timer_canceled - 切断タイマーキャンセル通知

プレイヤーが再接続し、切断タイマーがキャンセルされたことを通知します。

```typescript
{
  "type": "disconnect_timer_canceled",
  "role": "politician"
}
```

**送信タイミング**: 切断したプレイヤーが再接続した時

---

### room_converted_to_ai - AI対戦モードへの変換通知

5分経過後、部屋がAI対戦モードに切り替わったことを通知します。

```typescript
{
  "type": "room_converted_to_ai",
  "addedRole": "politician" // 追加されたAIプレイヤーの役割
}
```

**送信タイミング**: 切断タイマーが発火し、AIプレイヤーが追加された時

---

### matching_failed - マッチング失敗通知

マッチング中にメンバーが不足し、マッチングが失敗したことを通知します。

```typescript
{
  "type": "matching_failed",
  "reason": "全てのプレイヤーが退出したため、マッチングが失敗しました"
}
```

**送信タイミング**: マッチング中に以下の条件を満たした時
- 全プレイヤーが退出した
- 政治家役が退出した
- マッチング開始から1時間が経過した（タイムアウト）

**処理内容**:
- ゲーム状態を`matching_failed`に更新
- DBのルーム状態を更新
- フロントエンドではトップページにリダイレクト

**マッチングタイムアウト**:
- マッチング開始から1時間経過すると自動的にルームが解散されます
- Durable Objects Alarmsで実装（`backend/src/lib/game-room/matching-timeout-manager.ts`）
- AI対戦モードではタイムアウトは設定されません（即座にゲーム開始）

---

### error - エラー通知

エラーが発生したことを通知します。

```typescript
{
  "type": "error",
  "message": "エラーメッセージ"
}
```

**送信タイミング**:
- 不正な操作を実行した時
- 権限がない操作を実行した時
- その他のエラーが発生した時

**エラー例**:
- "政治家のみがカードを選択できます"
- "探偵のみが質問できます"
- "質問は3回までです"
- "未回答の質問があります"

---

## ゲーム状態フロー

```
matching
  ↓ (政治家がカード選択) ※AI対戦モードでは自動的にスキップ
  ↓ (マッチング失敗時 → matching_failed)
card_selecting
  ↓ (カード選択完了)
questioning
  ↓ (探偵が推理実行)
finished
```

**重要**:
- カード選択後の状態は`"questioning"`であり、`"playing"`ではありません（`backend/src/durable-objects/GameRoom.ts:405`）
- **AI対戦モードでは、AIプレイヤー追加時に自動的にマッチングを終了してゲーム開始**
  - ユーザーはマッチング画面を見ることなく、直接`card_selecting`状態に遷移
  - `backend/src/lib/game-room/ai-players/setup.ts`の`addAiPolitician`/`addAiDetective`で実装
- **マッチング失敗**: マッチング中に全プレイヤーまたは政治家が退出した場合、`matching_failed`状態に遷移

---

## WebSocket接続の注意点

### useEffectの依存配列（重要）

**問題**: コールバック関数（`onOpen`、`onClose`、`onError`）を依存配列に含めると、無限ループが発生します。

**解決策**: `useRef`でコールバック関数を保存し、依存配列から除外します。

**実装ファイル**: `frontend/src/hooks/useGameWebSocket.ts:15-35`

### disconnect関数の提供

ルーム一覧に戻る際に、WebSocket接続を明示的に切断する必要があります。

**重要**: `disconnect`関数は必ずGamePlayコンポーネントのpropsとして渡す必要があります（`frontend/src/routes/rooms.$id.tsx:292`）。

---

## ページリロード時の再接続

ページをリロードしても、プレイヤーの役割を維持したまま再接続できる仕組みを実装しています。

**仕組み**:
1. 初回アクセス時に`crypto.randomUUID()`でユーザーIDを生成
2. localStorageに永続化（キー: `policy-detective-user-id`）
3. JoinMessageに`userId`を含めて送信
4. バックエンドで既存セッションを検索し、役割を維持

**実装ファイル**:
- `frontend/src/lib/userId.ts` - ユーザーID管理
- `backend/src/durable-objects/GameRoom.ts:200-250` - 再接続処理

---

## プレイヤー離脱時のAI対戦モード自動切替

プレイヤーが切断した際に、5分後に自動的にAI対戦モードに切り替わる機能を実装しています。

**仕組み**:
1. **切断検知**: 政治家または全探偵が切断した場合を検知
2. **Durable Objects Alarmsの活用**: `ctx.storage.setAlarm(Date.now() + 5 * 60 * 1000)`で5分後のアラームを設定
3. **再接続時のタイマーキャンセル**: プレイヤーが再接続した場合、タイマーをキャンセル
4. **AI追加**: タイマー発火時に、AIプレイヤーを追加

**実装ファイル**:
- `backend/src/lib/game-room/disconnect-timer-manager.ts` - タイマー管理
- `backend/src/durable-objects/GameRoom.ts:400-450` - タイマー発火時の処理

---

## テスト方法

### テストページ

開発サーバーを起動後、テストページにアクセス：

```
http://localhost:8787/test-websocket.html
```

複数のブラウザタブで開いて、マルチプレイヤー機能をテストできます。

### ブラウザ開発者ツール

1. 開発者ツールを開く（F12）
2. Network タブ → WS フィルター
3. WebSocket接続を選択
4. Messages タブでメッセージの送受信を確認

---

## 関連ドキュメント

- [APIエンドポイント](./endpoints.md)
- [認証](./authentication.md)
- [実装パターン集](../guides/implementation-patterns.md#7-websocket実装durable-objects)
- [アーキテクチャ概要](../architecture/overview.md)
