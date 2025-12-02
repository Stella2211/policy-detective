# 実装パターン集

このドキュメントでは、プロジェクト内で推奨される実装パターンをファイルパスとともに紹介します。

## 1. データベーススキーマ定義

### 基本パターン

**ファイル**: `backend/src/db/schema.ts`

**ポイント**:
- `integer`型 + `mode: "timestamp"`でタイムスタンプを管理
- `sql`タグ関数で`(unixepoch())`をデフォルト値に使用
- `notNull()`や`default()`で制約を明示

**参考**: `backend/src/db/schema.ts` (cards、rooms、playerSessions、roomCardsテーブルなど)

---

## 2. APIエンドポイントの実装（createFactoryパターン）

### 基本的なGETエンドポイント

**ファイル**: `backend/src/routes/cards/get-cards.ts`

**ポイント**:
- `factory.createHandlers()`で完全な型推論を実現
- `createDb()`ヘルパーでDrizzleインスタンスを取得
- 画像URLは動的に生成（`addImageUrl()`ヘルパー）

### バリデーション付きPOSTエンドポイント

**ファイル**: `backend/src/routes/cards/create-card.ts`

**ポイント**:
- `zValidator("json", schema)`でリクエストボディを検証
- `c.req.valid("json")`で型安全に検証済みデータにアクセス
- `returning()`でINSERT後のデータを取得

### エンドポイントの統合

**ファイル**:
- `backend/src/routes/cards/index.ts` - エクスポート統合
- `backend/src/index.ts:41-50` - ルート定義

**ポイント**:
- `createHandlers`は配列を返すため、スプレッド演算子（`...`）でルートに登録
- `AppType`をエクスポートしてフロントエンド側の型安全性を確保

---

## 3. バリデーション実装（Zod）

### スキーマ定義

**ファイル**: `backend/src/schemas/cards.ts`

**ポイント**:
- エラーメッセージは日本語でユーザーフレンドリーに
- `.transform()`で型変換を行う（例: 文字列から数値へ）
- `.nullable().optional()`で任意フィールドを定義

### エンドポイントでの使用

**ファイル**: `backend/src/routes/cards/create-card.ts`

**ポイント**:
- `zValidator`でバリデーターを適用
- `c.req.valid("json")`で検証済みデータを取得
- パラメータとボディの両方をバリデーション可能

---

## 4. データベース削除操作（FOREIGN KEY制約の扱い）

### カード削除時のパターン

**ファイル**:
- `backend/src/routes/cards/delete-card.ts:30-31` - 単一カード削除
- `backend/src/routes/cards/bulk-delete-cards.ts` - 複数カード一括削除

**問題**:
- `roomCards`テーブルがカードを参照しているため、直接削除すると`FOREIGN KEY constraint failed`エラーが発生

**解決パターン**:
```typescript
// 1. 関連するroomCardsを先に削除
await db.delete(schema.roomCards).where(eq(schema.roomCards.cardId, id))

// 2. カードを削除
await db.delete(schema.cards).where(eq(schema.cards.id, id))
```

**複数削除の場合**:
```typescript
// 1. 関連するroomCardsを先に削除
await db
  .delete(schema.roomCards)
  .where(inArray(schema.roomCards.cardId, ids))

// 2. カードを一括削除
await db.delete(schema.cards).where(inArray(schema.cards.id, ids))
```

**ポイント**:
- CASCADE DELETE設定がない場合、参照先を先に削除する
- トランザクションは不要（D1は自動的にロールバック）
- 存在チェックを先に行い、404エラーを返す

**参考**: [トラブルシューティング - FOREIGN KEY制約エラー](./troubleshooting.md#5-カード削除時のforeign-key制約エラー)

---

## 5. フロントエンド実装パターン

### Hono RPC Client（型安全なAPI呼び出し）

**ファイル**:
- `frontend/src/lib/client.ts`
- `admin/src/lib/client.ts`

**ポイント**:
- `hc<AppType>()`で完全な型推論
- 管理画面ではJWTトークンを自動的にヘッダーに付与

### TanStack Query（サーバーステート管理）

**ファイル例**:
- `frontend/src/routes/rooms.$id.tsx:47-58` - ルーム情報とチャット履歴取得
- `admin/src/routes/cards.tsx:32-39` - カード一覧取得
- `admin/src/routes/index.tsx:16-23` - 統計情報取得

**ポイント**:
- **`useSuspenseQuery`を優先的に使用** - 手動のローディング状態管理が不要になる
- `queryKey`でキャッシュを管理
- `queryFn`で型安全なAPI呼び出し
- `invalidateQueries`でキャッシュを無効化
- `useSuspenseQuery`を使用すると`data`が常に存在することが型レベルで保証される（`data`は`undefined`にならない）

**useSuspenseQueryの利点**:
- ローディング状態（`isLoading`）の管理が不要
- データの存在が保証されるため、オプショナルチェイニング（`?.`）や null チェックが不要
- コンポーネントがよりシンプルになる

### カスタムフック抽出

**ファイル例**:
- `frontend/src/hooks/useGameWebSocket.ts` - WebSocket管理
- `frontend/src/hooks/useGameDialogs.ts` - ダイアログ状態管理
- `frontend/src/hooks/useSuggestQuestion.ts` - AI質問候補生成
- `admin/src/hooks/useCardMutations.ts` - CRUDミューテーション

**ポイント**:
- 複雑な状態管理をフックに分離
- 単一責任の原則に従う
- ファイルサイズ200行以下を目標

**AI質問候補生成の実装例**:

**ファイル**: `frontend/src/hooks/useSuggestQuestion.ts`

`useMutation`を使用してAI質問候補を生成:
```typescript
export function useSuggestQuestion(roomId: string) {
  return useMutation({
    mutationFn: async () => {
      const response = await client.rooms[":roomId"]["suggest-question"].$post({
        param: { roomId },
      })
      // エラーハンドリングと型安全なレスポンス処理
      const data = await response.json()
      return data.suggestedQuestion
    },
  })
}
```

**使用例**: `frontend/src/components/game/QuestionChat.tsx:57-58, 168-177`
- ボタンクリックでAI質問候補を生成
- 成功時に質問入力欄に自動入力
- `isPending`で生成中の状態を管理

### ユーティリティ関数の分離

**ファイル例**:
- `frontend/src/lib/game-status.ts` - ゲームステータス判定
- `frontend/src/lib/websocket-message-handlers.ts` - WebSocketメッセージハンドリング
- `admin/src/lib/badge-helpers.tsx` - バッジ生成

**ポイント**:
- コンポーネントから独立したロジックを分離
- テストしやすい純粋関数に
- 型ガードも分離（`admin/src/lib/type-guards.ts`）

### LocalStorage管理

**ファイル**:
- `frontend/src/lib/userId.ts` - ユーザーID管理
- `frontend/src/lib/displayName.ts` - 表示名管理
- `frontend/src/lib/exhibitionMode.ts` - 展示モード管理

**ポイント**:
- **ユーザーIDと表示名をLocalStorageで永続化**
- ページリロード時も値を保持
- try-catchでlocalStorage利用不可時のフォールバック

**展示モード**:
イベント出展時にユーザー名の永続化を無効にする機能です。

- サイドメニューのトグルスイッチで有効/無効を切り替え
- 展示モードがオンの場合、トップページ読込時にユーザー名（表示名）がクリアされる
- 設定はlocalStorageに保存され、ブラウザを閉じても保持される

**実装ファイル**:
- `frontend/src/lib/exhibitionMode.ts` - 展示モードの取得・設定
- `frontend/src/components/Header.tsx` - サイドメニューのトグルUI
- `frontend/src/routes/index.tsx` - トップページでのクリア処理

**実装パターン**:
```typescript
// frontend/src/lib/displayName.ts
const DISPLAY_NAME_KEY = "policy-detective-display-name"

export function getDisplayName(): string {
  try {
    return localStorage.getItem(DISPLAY_NAME_KEY) || ""
  } catch (error) {
    console.warn("localStorage is not available:", error)
    return ""
  }
}

export function saveDisplayName(displayName: string): void {
  try {
    const trimmedName = displayName.trim()
    if (trimmedName) {
      localStorage.setItem(DISPLAY_NAME_KEY, trimmedName)
    } else {
      localStorage.removeItem(DISPLAY_NAME_KEY)
    }
  } catch (error) {
    console.warn("localStorage is not available:", error)
  }
}
```

**使用例**:
```typescript
// frontend/src/hooks/useRoleSelection.ts
import { getDisplayName, saveDisplayName } from "../lib/displayName"

// 初期値をLocalStorageから読み込み
const [displayName, setDisplayName] = useState(() => getDisplayName())

// 送信時に保存
const handleSubmit = async () => {
  saveDisplayName(displayName)
  // ...
}
```

**重要な注意点**:
- LocalStorageから取得した値はURLパラメータに含めない
- 各画面で直接`getDisplayName()`を呼び出して取得
- セキュリティ上、機密情報はLocalStorageに保存しない

### カードUI実装（CardGrid）

**ファイル**:
- `frontend/src/components/game/CardGrid.tsx` - カード表示コンポーネント
- `frontend/src/components/game/CardSelectionScreen.tsx` - カード選択画面
- `frontend/src/routes/rooms.$id.tsx` - カード枠画像設定の取得と渡し

**ポイント**:
- **CardGridコンポーネント**で統一的なカード表示を実現
- 背景画像（`frameImageUrl`）を使用したカードデザイン
- カードのアスペクト比は背景画像に合わせて2:3
- タイトル（上部）、メイン画像（中央）、説明（下部）の縦配置
- 説明部分の背景は薄い青色（`bg-blue-50/95`）
- グリッド列数は画面幅に応じて調整（2列 → 3列 → 4列）

**背景画像の取得と渡し方**:
```typescript
// frontend/src/routes/rooms.$id.tsx
const { data: frameImageSetting } = useSuspenseQuery({
  queryKey: ["settings", "card_frame_image_key"],
  async queryFn() {
    const res = await client.settings[":key"].$get({
      param: { key: "card_frame_image_key" },
    })
    // ...
  },
})

const frameImageUrl = frameImageSetting?.value
  ? `${IMAGES_BASE_URL}/${frameImageSetting.value}`
  : null
```

**CardGridの使用例**:
```typescript
<CardGrid
  cards={cards}
  selectedCardId={selectedCardId}
  onCardClick={handleCardClick}
  isClickable={true}
  myRole="politician"
  gameStatus="card_selecting"
  frameImageUrl={frameImageUrl}  // 背景画像URLを渡す
/>
```

**重要な注意点**:
- すべてのカード表示は`CardGrid`コンポーネントを使用（カード選択画面、ゲームプレイ画面）
- `frameImageUrl`が`null`の場合は、グラデーション背景がフォールバックとして表示される
- カードの角丸は背景画像のデザインに応じて調整可能（現在は`rounded-[10px]`）

### レスポンシブなカード表示

**ファイル**: `frontend/src/components/game/CardGrid.tsx:34-50, 111-191`

CardGridコンポーネントは、画面サイズに応じて2つのレイアウトモードをサポートします。

**レイアウトモード**:
- `"grid"`: グリッドレイアウト（デフォルト）
  - `columns`プロップで列数を制御
  - 画面幅に応じて列数を変更（例: `{ base: 1, sm: 2, lg: 2, twoXl: 3 }`）
- `"horizontal-scroll"`: 横スクロールレイアウト
  - カード幅固定（280px）
  - スナップスクロール対応（`snap-x snap-mandatory`）
  - flexレイアウトで横並び表示

**カード選択画面のパターン**:

**ファイル**: `frontend/src/components/game/CardSelectionScreen.tsx:84`

スマホでは縦一列、タブレット以上では複数列のグリッド表示:
```typescript
<CardGrid
  columns={{ base: 1, sm: 2, lg: 2, twoXl: 3 }}
  // その他のprops...
/>
```

**ゲームプレイ画面のパターン**:

**ファイル**: `frontend/src/components/game/GamePlay.tsx:135-177`

スマホでは横スクロール、PC（lg以上）ではグリッド表示に切り替え:
```typescript
{/* スマホ: 横スクロール */}
<div className="lg:hidden">
  <CardGrid layout="horizontal-scroll" />
</div>

{/* PC: グリッド */}
<div className="hidden lg:block">
  <CardGrid />
</div>
```

**ポイント**:
- 同じCardGridコンポーネントを2回使用し、Tailwindのレスポンシブクラスで切り替え
- スマホでは横スクロールでカードを快適に閲覧可能
- PCではグリッド表示で一覧性を確保

---

## 6. 画像アップロード実装

### imagesサービス（R2連携）

**ファイル**:
- `images/src/routes/upload.ts` - 画像アップロード
- `images/src/routes/get-image.ts` - 画像取得
- `images/src/middleware/jwtAuth.ts` - JWT認証ミドルウェア

**ポイント**:
- `nanoid()`でユニークなファイルキーを生成
- R2の`put()`メソッドでアップロード
- レスポンスヘッダーに長期キャッシュを設定（`cache-control: public, max-age=31536000, immutable`）
  - `public`: すべてのキャッシュで保存可能
  - `max-age=31536000`: 1年間キャッシュ（31,536,000秒）
  - `immutable`: リソースが不変であることを示す
- ETagヘッダーでキャッシュの検証をサポート
- **アップロードエンドポイント（`/upload`）はJWT認証が必須**
- 画像取得エンドポイント（`/:key`）は認証不要（公開アクセス）

### バックエンド（imageKey管理）

**ファイル**:
- `backend/src/lib/images.ts` - 画像URL生成ヘルパー
- `backend/src/routes/cards/get-cards.ts` - レスポンス時にimageUrl生成

**ポイント**:
- DBには`imageKey`のみを保存
- APIレスポンス時に`imageUrl`を動的生成
- 環境に応じてベースURLを切り替え

### 管理画面UI

**ファイル**:
- `admin/src/components/ImageUpload.tsx` - ドラッグ&ドロップUI
- `admin/src/components/BulkCardUpload.tsx` - 一括アップロード
- `admin/src/lib/client.ts` - 認証付きアップロードヘルパー

**ポイント**:
- ドラッグ&ドロップとファイル選択の両方に対応
- プレビュー表示
- クライアント側とサーバー側の両方でバリデーション
- **`uploadImage()`ヘルパー関数でJWTトークンを自動付与**
  - localStorageからトークンを取得
  - `Authorization: Bearer <token>`ヘッダーを自動追加
  - エラーハンドリングを含む

### カード枠画像の設定

カード枠画像は、設定APIを通じて管理されます。

**ファイル**:
- `admin/src/components/cards/CardFrameSettings.tsx` - カード枠画像設定UI
- `backend/src/routes/settings/get-setting.ts` - 設定取得
- `backend/src/routes/settings/update-setting.ts` - 設定更新

**実装フロー**:
1. 管理画面で枠画像をアップロード（`uploadImage()`を使用）
2. 画像キーを取得し、`PUT /admin/settings/card_frame_image_key`で設定に保存
3. フロントエンドは`GET /settings/card_frame_image_key`で設定を取得
4. 画像キーから完全なURLを生成し、カードの背景画像として表示

**注意事項**:
- 設定の取得は認証不要（公開アクセス）
- 設定の更新は管理者権限が必要（JWT認証）
- 枠画像が設定されていない場合、カードは枠なしで表示されます

---

## 7. ZIP一括アップロード実装

### ZIPファイル構造

```
cards.zip
├── cards.json (または cards.csv)
└── images/
    ├── card1.jpg
    └── card2.jpg
```

### 実装ファイル

**ファイル**:
- `admin/src/components/BulkCardUpload.tsx` - ZIP一括アップロード
- `admin/src/lib/csv.ts` - CSV解析
- `admin/src/lib/file-utils.ts` - ファイル操作

**ポイント**:
- JSZipでブラウザ上でZIPファイルを解析
- JSON/CSV両形式に対応
- 進捗表示とエラーハンドリング

---

## 8. WebSocket実装（Durable Objects）

### Durable Objectsの設定

**ファイル**:
- `backend/wrangler.jsonc` - Durable Objects設定
- `backend/worker-configuration.d.ts` - 型定義

### GameRoom Durable Object

**ファイル**:
- `backend/src/durable-objects/GameRoom.ts` - ゲームルーム管理
- `backend/src/lib/game-room/` - 共通ライブラリ（2025-11-04リファクタリング済み）

**共通ライブラリの構成**:
- `types.ts` - 共通型定義
- `message-sender.ts` - WebSocket通信
- `disconnect-timer-manager.ts` - 切断タイマー管理（Durable Objects Alarms使用）
- `role-manager.ts` - 役割割り当てロジック
- `session-db.ts` - セッションDB操作
- `player-manager.ts` - プレイヤー管理
- `game-flow-manager.ts` - ゲームフロー管理
- `ai-player-manager.ts` - AIプレイヤー管理
- `join-handlers/` - 参加処理関連
- `ai-players/` - AIプレイヤー関連

### WebSocketエンドポイント

**ファイル**:
- `backend/src/routes/websocket/game-room.ts` - WebSocket接続エンドポイント
- `backend/src/index.ts:51-52` - ルート定義

### フロントエンドでのWebSocket接続

**ファイル**:
- `frontend/src/hooks/useGameWebSocket.ts` - WebSocket接続管理

**重要な注意点**:
- **useEffectの依存配列**: コールバック関数（`onOpen`、`onClose`、`onError`）を依存配列に含めると無限ループが発生
- **解決策**: `useRef`でコールバック関数を保存し、依存配列から除外（詳細: `frontend/src/hooks/useGameWebSocket.ts:15-35`）

### WebSocketメッセージ型定義

**ファイル**:
- `backend/src/types/websocket.ts` - サーバー側の型定義
- `frontend/src/types/websocket.ts` - クライアント側の型定義

**ポイント**:
- クライアント・サーバー間で型を共有
- Union型でメッセージの種類を定義

### ページリロード時の再接続

**ファイル**:
- `frontend/src/lib/userId.ts` - ユーザーID管理（localStorage）
- `backend/src/durable-objects/GameRoom.ts:200-250` - 再接続処理

**ポイント**:
- `crypto.randomUUID()`でユーザーIDを生成し、localStorageに保存
- JoinMessageに`userId`を含めて送信
- バックエンドで既存セッションを検索し、役割を維持

### プレイヤー離脱時のAI対戦モード自動切替

**ファイル**:
- `backend/src/lib/game-room/disconnect-timer-manager.ts` - タイマー管理
- `backend/src/durable-objects/GameRoom.ts:268-331` - タイマー発火時の処理

**ポイント**:
- Durable Objects Alarmsで5分後のタイマーを設定
- 再接続時にタイマーをキャンセル
- タイマー発火時にAIプレイヤーを追加

### マッチングタイムアウト（1時間）

**ファイル**:
- `backend/src/lib/game-room/matching-timeout-manager.ts` - タイムアウト管理
- `backend/src/lib/game-room/join-handlers/helpers.ts:123-124` - タイマー設定
- `backend/src/lib/game-room/game-flow-manager.ts:46-47` - タイマーキャンセル
- `backend/src/durable-objects/GameRoom.ts:268-331` - タイマー発火時の処理

**ポイント**:
- マッチング開始時（`initializeOrUpdateGameState`）に1時間後のAlarmを設定
- マッチング終了時（`handleStartMatchingEnd`）にタイマーをキャンセル
- タイムアウト時に`matching_failed`通知を送信してルームを解散
- AI対戦モードでは自動的にマッチングが終了するため、タイムアウトは設定されない
- 切断タイマー（5分）と統合的に管理（Durable Objects Alarmは1つのみ設定可能）

**alarm()関数の処理フロー**:
```typescript
async alarm(): Promise<void> {
  // 1. マッチングタイムアウトをチェック（1時間）
  if (matchingTimeoutInfo) {
    await handleMatchingTimeout(ctx)
    return
  }

  // 2. 切断タイマーをチェック（5分）
  if (disconnectTimerInfo) {
    // AI対戦モードに切り替え
    await addAiPlayer(ctx, ...)
    return
  }
}
```

---

## 9. AI対戦機能の実装

### Gemini AI統合

**ファイル**:
- `backend/src/lib/gemini.ts` - Gemini AI機能

**主要関数**:
- `generateAiPoliticianAnswer`: AI政治家の質問回答
- `generateAiDetectiveQuestion`: AI探偵の質問生成
- `generateAiDetectiveGuess`: AI探偵の推理実行

**ポイント**:
- Vercel AI SDKの`generateObject`を使用
- Zodスキーマで構造化出力を実現
- 型安全なAI応答

### GameRoom Durable Objectとの統合

**ファイル**:
- `backend/src/lib/game-room/ai-players/` - AIプレイヤー関連
  - `setup.ts` - AIプレイヤーセットアップ
  - `politician-actions.ts` - AI政治家のアクション
  - `detective-actions.ts` - AI探偵のアクション

**ポイント**:
- AIプレイヤーは通常のプレイヤーと同じように`playerSessions`に登録
- 既存のゲームフローを最大限再利用
- カード選択はランダム（AIバイアスを排除）
- **AI対戦モードでは、AIプレイヤー追加時に自動的にマッチングを終了してゲーム開始**
  - `addAiPolitician`/`addAiDetective`に`onAutoStart`コールバックを渡すことで実現
  - ユーザーはマッチング画面を見ることなく、直接カード選択画面に遷移

**重要な実装パターン - GameRoomContextプロパティの更新**:

`GameRoomContext`は`getContext()`メソッドで作成されるため、セッターメソッド（`setAiPoliticianId`、`setAiDetectiveId`、`setIsAiGame`）を呼び出すだけでは、コンテキストオブジェクト自体のプロパティは更新されません。**必ずセッター呼び出しと直接代入の両方を行ってください**。

```typescript
// backend/src/lib/game-room/ai-players/setup.ts
export async function addAiPolitician(ctx: GameRoomContext, ...): Promise<void> {
  const aiPlayerId = crypto.randomUUID()

  // 1. セッターメソッドを呼び出す（Durable Objectのプロパティを更新）
  ctx.setAiPoliticianId(aiPlayerId)

  // 2. コンテキストオブジェクトのプロパティも直接更新（重要！）
  ctx.aiPoliticianId = aiPlayerId

  // ...
}
```

このパターンは以下の場所で必要です:
- `addAiPolitician`: `ctx.aiPoliticianId`の更新
- `addAiDetective`: `ctx.aiDetectiveId`の更新
- `handleNewJoin`: `ctx.isAiGame`の更新

**参考ファイル**:
- `backend/src/lib/game-room/ai-players/setup.ts:67-69`
- `backend/src/lib/game-room/ai-players/setup.ts:124-126`
- `backend/src/lib/game-room/join-handlers/new-join.ts:44-48`

### 役職選択ダイアログ

**ファイル**:
- `frontend/src/components/RoleSelectionDialog.tsx` - 役職選択UI
- `frontend/src/hooks/useRoleSelection.ts` - 役職選択ロジック

**ポイント**:
- ダイアログ上部にトグルスイッチでゲームモード選択（AI対戦 ⇔ オンラインマッチング）
- デフォルトはオンラインマッチング（`isAiMode: false`）
- AI対戦モード時は部屋作成時に`isAiGame: true`を送信
- 政治家/探偵両方の役職でAI対戦が可能

### AI対戦モードのUI調整

**ファイル**:
- `frontend/src/routes/rooms.$id.tsx` - ルームページ
- `frontend/src/components/game/GamePlay.tsx` - ゲームプレイコンポーネント

**ポイント**:
- AI対戦モード（`isAiGame: true`）では、チャット欄とプレイヤーリストを非表示
- 質問エリアが全幅表示になり、より大きな作業スペースを確保
- 条件分岐には`room.isAiGame`プロパティを使用
- `GamePlay`コンポーネントに`isAiGame`プロップを渡して制御

---

## 10. 定数管理

### 概要

すべてのURL定数（API、画像サービス、WebSocketなど）は各サービスの`config/constants.ts`ファイルに集約されています。環境変数による分岐は行わず、常に本番環境のURLを使用します。

### フロントエンド

**ファイル**: `frontend/src/config/constants.ts`

**定数**:
- `BACKEND_URL` - バックエンドAPIのURL
- `IMAGES_BASE_URL` - 画像サービスのURL
- `WS_PROTOCOL` - WebSocketプロトコル（wss:）
- `WS_HOST` - WebSocketサーバーのホスト
- `WS_BASE_URL` - WebSocketのベースURL

**使用例**:
```typescript
// frontend/src/lib/client.ts
import { BACKEND_URL } from "../config/constants"
export const client = hc<AppType>(BACKEND_URL)

// frontend/src/lib/websocket.ts
import { WS_BASE_URL } from "../config/constants"
export function buildWebSocketUrl(path: string, params?: Record<string, string>): string {
  return `${WS_BASE_URL}${path}${params ? '?' + new URLSearchParams(params) : ''}`
}
```

### 管理画面

**ファイル**: `admin/src/config/constants.ts`

**定数**:
- `BACKEND_URL` - バックエンドAPIのURL
- `IMAGES_BASE_URL` - 画像サービスのURL
- `AUTH_TOKEN_KEY` - 認証トークンのlocalStorageキー

**使用例**:
```typescript
// admin/src/lib/client.ts
import { BACKEND_URL, AUTH_TOKEN_KEY } from "../config/constants"
export const client = hc<AppType>(BACKEND_URL)

// admin/src/lib/images.ts
import { IMAGES_BASE_URL } from "../config/constants"
export function getImageUrl(imageKey: string | null): string | null {
  if (!imageKey) return null
  return `${IMAGES_BASE_URL}/${imageKey}`
}
```

### バックエンド

**ファイル**: `backend/src/config/constants.ts`

**定数**:
- `getImagesBaseUrl(env: Bindings)` - 画像サービスのURLを取得（関数）

**使用例**:
```typescript
// backend/src/config/constants.ts
export function getImagesBaseUrl(env: Bindings): string {
  const isDevelopment = env.ENVIRONMENT === "development"
  return isDevelopment
    ? "http://localhost:18787"
    : "https://images.policy-detective.starry-night.dev"
}

// backend/src/lib/images.ts
export function getImagesBaseUrl(env: Bindings): string {
  return getImagesBaseUrlFromConfig(env)
}

// backend/src/routes/cards/get-cards.ts
const baseUrl = getImagesBaseUrl(c.env)
return c.json(cards.map((card) => addImageUrl(card, baseUrl)))
```

**ポイント**:
- 環境変数`env.ENVIRONMENT`を使って開発環境と本番環境を分岐
- 定数は関数として実装し、ランタイム環境変数（`c.env`）を受け取る
- フロントエンドに返す画像URLが環境に応じて正しく生成される

---

## 11. 認証実装（Discord Webhook + JWT）

### バックエンド

**ファイル**:
- `backend/src/routes/auth/` - 認証関連エンドポイント
- `backend/src/middleware/jwtAuth.ts` - JWT認証ミドルウェア
- `backend/src/lib/auth-code.ts` - 認証コード生成・送信

**ポイント**:
- Discord Webhookで8桁の認証コードを送信
- JWTトークン（7日間有効）を発行
- `/admin/*`エンドポイントをJWT認証で保護

### 管理画面

**ファイル**:
- `admin/src/components/AuthGate.tsx` - 認証ゲート
- `admin/src/lib/client.ts` - JWTトークン付きクライアント

**ポイント**:
- localStorageにJWTトークンを保存
- API呼び出し時に`Authorization: Bearer <token>`ヘッダーを自動付与

---

## 12. エラーロギング（Discord通知）

### バックエンド・画像サービス共通

**ファイル**:
- `backend/src/lib/logger.ts` - エラーログ機能
- `images/src/lib/logger.ts` - エラーログ機能（画像サービス用）

**基本的な使い方**:
```typescript
import { logError } from "../../lib/logger"

try {
  // 何らかの処理
} catch (error) {
  logError(c.env, "POST /auth/request-code", error)
  throw new HTTPException(500, { message: "Internal server error" })
}
```

**ポイント**:
- すべてのエラーを`logError(env, context, error)`で記録
- コンソールへの出力 + Discord Webhookで管理者に通知
- Discord送信は非同期（`void`）で実行し、エラー処理を遅延させない
- テスト環境では実際のWebhook送信をスキップ
- メッセージサイズ制限（2000文字）を考慮して自動トランケート

**Discord送信の動作**:
- 環境変数`DISCORD_WEBHOOK_URL`が設定されている場合のみ送信
- Discord送信失敗時もアプリケーションは継続（無限ループを防ぐ）
- エラーコンテキスト、タイムスタンプ、エラー詳細を含む

**GameRoom内での使用**:
```typescript
import { logError } from "../logger"
import type { GameRoomContext } from "./types"

// GameRoomContextにはenvが含まれている
export function broadcast(ctx: GameRoomContext, message: ServerMessage): void {
  try {
    session.socket.send(JSON.stringify(message))
  } catch (error) {
    logError(ctx.env, `broadcast to player ${playerId}`, error)
  }
}
```

**環境変数設定**:
- 開発環境: `backend/.dev.vars`, `images/.dev.vars`に`DISCORD_WEBHOOK_URL`を追加
- 本番環境: `wrangler secret put DISCORD_WEBHOOK_URL`で設定

---

## 参考リンク

- [開発ワークフロー](./workflow.md)
- [コーディング規約](./coding-conventions.md)
- [トラブルシューティング](./troubleshooting.md)
- [API仕様](../api/endpoints.md)
- [WebSocketプロトコル](../api/websocket-protocol.md)
- [データベーススキーマ](../database/schema.md)
- [テスト哲学](../testing/philosophy.md)
