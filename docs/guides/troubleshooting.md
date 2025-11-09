# トラブルシューティング

## よくある問題と解決方法

### 1. 型エラーが発生する

**症状**:
- TypeScriptの型チェックでエラーが発生
- エディタで赤波線が表示される

**解決方法**:

#### 全サービスの型チェック
```bash
# ルートディレクトリで
bun run check
```

#### 個別サービスの型チェック
```bash
bun run check:frontend
bun run check:backend
bun run check:admin
bun run check:images
bun run check:root
```

#### その他のチェックポイント
- バックエンドの`AppType`が正しくエクスポートされているか確認
- `tsconfig.json`のパス設定を確認
- Cloudflareバインディング型定義を再生成:
  ```bash
  cd backend && bun run cf-typegen
  # または
  cd images && bun run cf-typegen
  ```

---

### 2. 開発サーバーが起動しない

**症状**:
- `bun run dev`でエラーが発生
- ポートが既に使用されているというエラー

**解決方法**:

#### ポートの確認
- フロントエンド: 3000
- 管理画面: 3001
- 画像サービス: 3002
- バックエンド: 8787

これらのポートが使用中でないか確認:
```bash
# macOS/Linux
lsof -i :3000
lsof -i :8787

# Windows
netstat -ano | findstr :3000
netstat -ano | findstr :8787
```

#### 依存関係の再インストール
```bash
# node_modulesを削除
rm -rf node_modules
rm -rf frontend/node_modules
rm -rf backend/node_modules
rm -rf admin/node_modules
rm -rf images/node_modules

# 再インストール
bun install
```

#### 各ワークスペースで個別にインストール
```bash
cd frontend && bun install
cd ../backend && bun install
cd ../admin && bun install
cd ../images && bun install
```

---

### 3. Cloudflare Workersへのデプロイエラー

**症状**:
- `bun run deploy`でエラーが発生
- 認証エラーが表示される

**解決方法**:

#### ログイン
```bash
bunx wrangler login
```

#### 設定ファイルの確認
- `backend/wrangler.jsonc` が正しく設定されているか確認
- `images/wrangler.jsonc` が正しく設定されているか確認

#### 認証状態の確認
```bash
bunx wrangler whoami
```

#### シークレットの設定
```bash
cd backend
wrangler secret put JWT_SECRET
wrangler secret put DISCORD_WEBHOOK_URL
wrangler secret put GEMINI_API_KEY
```

---

### 4. データベース関連のエラー

#### ローカルDBが見つからない

**解決方法**:
```bash
# ルートディレクトリで開発サーバーを起動（DBを初期化）
bun run dev
```

#### マイグレーションエラー

**解決方法**:
```bash
cd backend

# マイグレーションファイルを確認
ls drizzle/migrations/

# マイグレーションを再生成
bun run db:generate

# ローカルに適用
bun run db:migrate:local

# 本番に適用（注意して実行）
bun run db:migrate:prod
```

#### スキーマ変更が反映されない

**解決方法**:
1. `backend/src/db/schema.ts` を編集
2. マイグレーションを生成: `bun run db:generate`
3. ローカルに適用: `bun run db:migrate:local`
4. 開発サーバーを再起動

#### Drizzle Studioが起動しない

**解決方法**:
```bash
# 先に開発サーバーを起動してローカルDBを初期化
bun run dev

# 別のターミナルでDrizzle Studioを起動
cd backend
bun run db:studio
```

---

### 5. カード削除時のFOREIGN KEY制約エラー

**症状**:
- 管理画面でカードを削除しようとすると「FOREIGN KEY constraint failed」エラーが発生
- エラーメッセージ: `D1_ERROR: FOREIGN KEY constraint failed: SQLITE_CONSTRAINT`

**原因**:
- `roomCards`テーブルが削除しようとしているカードを参照している
- SQLiteのFOREIGN KEY制約により、参照されているレコードは削除できない

**解決方法**:

この問題は修正済みです。`backend/src/routes/cards/delete-card.ts:30-31`および`backend/src/routes/cards/bulk-delete-cards.ts`で、カード削除前に関連する`roomCards`を先に削除するように実装されています。

**実装パターン**:
```typescript
// 関連するroomCardsを先に削除
await db.delete(schema.roomCards).where(eq(schema.roomCards.cardId, id))

// カードを削除
await db.delete(schema.cards).where(eq(schema.cards.id, id))
```

もし古いコードでこのエラーが発生する場合は、最新のコードに更新してください。

**参考ファイル**:
- `backend/src/routes/cards/delete-card.ts`
- `backend/src/routes/cards/bulk-delete-cards.ts`

---

### 6. WebSocket / Durable Objects関連のエラー

#### WebSocket接続が失敗する

**症状**:
- フロントエンドでWebSocketエラーが発生
- 接続が確立されない

**解決方法**:
- 開発サーバーが正常に起動しているか確認: `bun run dev`
- ブラウザの開発者ツールでエラーメッセージを確認
- WebSocketエンドポイントのURLを確認:
  - 開発環境: `ws://localhost:8787/ws/:roomId`
  - 本番環境: `wss://api.policy-detective.example.com/ws/:roomId`

#### Durable Objectが認識されない

**解決方法**:
```bash
cd backend

# wrangler.jsonc の設定を確認
# durable_objects セクションが正しく設定されているか確認

# 型定義を再生成
bun run cf-typegen

# 開発サーバーを再起動
bun run dev
```

#### マイグレーションエラー

**解決方法**:
- `backend/wrangler.jsonc` の `migrations` セクションが正しく設定されているか確認
- マイグレーションタグが一意であることを確認

#### メッセージが届かない

**解決方法**:
- ブラウザの開発者ツールでWebSocketの接続状態とメッセージを確認:
  1. 開発者ツールを開く（F12）
  2. Network タブ → WS フィルター
  3. WebSocket接続を選択
  4. Messages タブでメッセージの送受信を確認

#### 型エラーが出る

**解決方法**:
- `backend/src/types/websocket.ts` の型定義を確認
- `frontend/src/types/websocket.ts` の型定義を確認
- クライアント・サーバー間で型の整合性を保つ

---

### 7. 画像アップロード関連のエラー

#### 画像アップロードが失敗する

**症状**:
- 管理画面から画像をアップロードできない
- エラーメッセージが表示される

**解決方法**:

#### ファイルサイズを確認
- 最大5MB
- それを超える場合は画像を圧縮

#### ファイル形式を確認
- 対応形式: PNG、JPG、WEBP、GIF
- その他の形式はサポートされていない

#### 画像サービスの起動を確認
```bash
# 画像サービスが起動しているか確認
lsof -i :3002
```

#### R2バケットの設定を確認
- `images/wrangler.jsonc` の `r2_buckets` セクションを確認
- Cloudflare ダッシュボードでR2バケットが作成されているか確認

---

### 8. 認証関連のエラー

#### Discord Webhookにメッセージが届かない

**解決方法**:
- `backend/.dev.vars` の `DISCORD_WEBHOOK_URL` が正しく設定されているか確認
- Discord WebhookのURLが有効か確認
- バックエンドのログでエラーメッセージを確認

#### JWTトークンが無効

**解決方法**:
- `backend/.dev.vars` の `JWT_SECRET` が設定されているか確認
- トークンの有効期限（7日間）を確認
- localStorageをクリアして再度認証

```javascript
// ブラウザのコンソールで実行
localStorage.clear()
```

---

### 9. AI対戦機能関連のエラー

#### Gemini APIエラー

**症状**:
- AI対戦モードでエラーが発生
- AI応答が返ってこない

**解決方法**:

#### APIキーの確認
```bash
# 開発環境
# backend/.dev.vars に GEMINI_API_KEY が設定されているか確認

# 本番環境
cd backend
wrangler secret put GEMINI_API_KEY
```

#### APIクォータの確認
- Google AI Studio でクォータを確認
- 無料プランの制限を超えていないか確認

#### エラーログの確認
- バックエンドのログでGemini APIのエラーメッセージを確認
- `backend/src/lib/gemini.ts` のエラーハンドリングを確認

#### AIプレイヤーが追加されない

**症状**:
- AI対戦モードで最初のプレイヤーが参加してもAIプレイヤーが追加されない
- ログに「Adding AI player」と表示されるが、実際には追加されていない

**解決方法**:

`GameRoomContext`のプロパティ更新パターンを確認してください。`getContext()`メソッドで作成されたコンテキストオブジェクトは、セッターメソッド（`setAiPoliticianId`、`setAiDetectiveId`、`setIsAiGame`）を呼び出しただけでは、コンテキストオブジェクト自体のプロパティは更新されません。

**正しい実装パターン**:
```typescript
// backend/src/lib/game-room/ai-players/setup.ts
export async function addAiPolitician(
  ctx: GameRoomContext,
  onAutoStart?: AutoStartCallback,
): Promise<void> {
  const aiPlayerId = crypto.randomUUID()

  // セッターメソッドを呼び出す（Durable Objectのプロパティを更新）
  ctx.setAiPoliticianId(aiPlayerId)

  // コンテキストオブジェクトのプロパティも直接更新（重要！）
  ctx.aiPoliticianId = aiPlayerId

  // ...
}
```

同様に、`addAiDetective`や`isAiGame`の更新時にも直接代入が必要です:
```typescript
// backend/src/lib/game-room/join-handlers/new-join.ts
if (room.length > 0) {
  const isAiGameFromDb = room[0].isAiGame ?? false
  ctx.setIsAiGame(isAiGameFromDb)  // セッター呼び出し
  ctx.isAiGame = isAiGameFromDb     // 直接代入（重要！）
}
```

**参考ファイル**:
- `backend/src/lib/game-room/ai-players/setup.ts:67-69` (AI政治家)
- `backend/src/lib/game-room/ai-players/setup.ts:124-126` (AI探偵)
- `backend/src/lib/game-room/join-handlers/new-join.ts:44-48` (isAiGame)

#### AI対戦モードでマッチング画面が表示される

**症状**:
- AI対戦モードで役職を選択した後、マッチング画面が表示されてしまう
- AIプレイヤーが追加されてもマッチング画面が消えない

**解決方法**:

フロントエンドでマッチング画面の表示条件に`!room.isAiGame`チェックを追加してください:

```typescript
// frontend/src/routes/rooms.$id.tsx
{gameState.status === "matching" && !room.isAiGame && (
  <MatchingScreen
    players={players}
    isHost={isHost}
    onStartGame={startMatchingEnd}
  />
)}
```

AI対戦モードでは、AIプレイヤーが追加された時点で自動的にマッチングが終了し、カード選択画面に遷移するため、マッチング画面を表示する必要がありません。

**参考ファイル**: `frontend/src/routes/rooms.$id.tsx:185`

#### AI政治家が質問に応答しない

**症状**:
- 探偵プレイヤーが質問をしてもAI政治家が応答しない
- ログに「Checking AI politician: { isAiGame: false, ... }」と表示される

**解決方法**:

これは上記の「AIプレイヤーが追加されない」と同じ原因です。`ctx.isAiGame`プロパティが正しく更新されていないため、質問処理時にAI応答の条件判定が失敗します。

`new-join.ts`で`ctx.isAiGame`を直接代入するパターンを追加してください（上記参照）。

---

## デバッグのヒント

### ブラウザ開発者ツールの活用

#### Console
- エラーメッセージの確認
- ログの出力: `console.log()`, `console.error()`

#### Network
- APIリクエストの確認
- レスポンスの内容を確認
- WebSocket通信の確認（WS フィルター）

#### Application
- localStorageの内容を確認
- Cookieの確認

### サーバーログの確認

#### ターミナルのログ
- `bun run dev` のターミナルでログを確認
- エラースタックトレースを確認

#### Cloudflare Workers ログ
```bash
cd backend
bunx wrangler tail
```

### データベースの確認

#### Drizzle Studio
```bash
cd backend
bun run db:studio
```

ブラウザで `https://local.drizzle.studio/` にアクセス

#### SQLiteファイルの直接確認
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

## まだ解決しない場合

### ログの収集
1. ブラウザの開発者ツールのConsoleタブのログをコピー
2. ターミナルのエラーログをコピー
3. 再現手順をまとめる

### GitHub Issueの作成
- エラーメッセージ
- 再現手順
- 環境情報（OS、ブラウザ、Bunバージョン）
- ログ

### 参考リンク
- [開発ワークフロー](./workflow.md)
- [実装パターン集](./implementation-patterns.md)
- [コーディング規約](./coding-conventions.md)
